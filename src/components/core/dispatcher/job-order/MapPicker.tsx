"use client";
import React, { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import axios from "axios";
import { YardInterface } from "@/types";
import { MapPin, Search } from "lucide-react";
import "leaflet/dist/leaflet.css";

const MapContainer = dynamic(() => import("react-leaflet").then((mod) => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then((mod) => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then((mod) => mod.Marker), { ssr: false });

const MapClickHandler = ({ onClick }: { onClick: (lat: number, lng: number) => void }) => {
    const [Component, setComponent] = useState<any>(null);

    useEffect(() => {
        import("react-leaflet").then((mod) => {
            const Handler = () => {
                mod.useMapEvents({
                    click(e) {
                        onClick(e.latlng.lat, e.latlng.lng);
                    },
                });
                return null;
            };
            setComponent(() => Handler);
        });
    }, [onClick]);

    if (!Component) return null;
    return <Component />;
};

const MapController = ({ center }: { center: [number, number] }) => {
    const [Component, setComponent] = useState<any>(null);

    useEffect(() => {
        import("react-leaflet").then((mod) => {
            const Controller = () => {
                const map = mod.useMap();
                useEffect(() => {
                    map.setView(center, map.getZoom());
                }, [center]);
                return null;
            };
            setComponent(() => Controller);
        });
    }, [center]);

    if (!Component) return null;
    return <Component />;
};

const defaultCenter: [number, number] = [20.941599, 106.059259];

interface MapPickerProps {
    initialLat?: number;
    initialLng?: number;
    initialName?: string;
    onConfirm: (lat: number, lng: number, name: string) => void;
    onClose: () => void;
    title: string;
    yards: YardInterface.Yard[];
}

export default function MapPicker({
    initialLat,
    initialLng,
    initialName,
    onConfirm,
    onClose,
    title,
    yards,
}: MapPickerProps) {
    const [isClient, setIsClient] = useState(false);
    const [L, setL] = useState<any>(null);
    const [markerPos, setMarkerPos] = useState<[number, number]>(
        initialLat && initialLng ? [initialLat, initialLng] : defaultCenter
    );
    const [mapCenter, setMapCenter] = useState<[number, number]>(
        initialLat && initialLng ? [initialLat, initialLng] : defaultCenter
    );
    const [placeName, setPlaceName] = useState(initialName || "");
    const [searchQuery, setSearchQuery] = useState("");
    const [searching, setSearching] = useState(false);

    useEffect(() => {
        setIsClient(true);
        import("leaflet").then((leaflet) => {
            setL(leaflet);
            delete (leaflet.Icon.Default.prototype as any)._getIconUrl;
            leaflet.Icon.Default.mergeOptions({
                iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
                iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
                shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
            });
        });
    }, []);

    const reverseGeocode = useCallback(async (lat: number, lng: number) => {
        try {
            const res = await axios.get("https://nominatim.openstreetmap.org/reverse", {
                params: {
                    lat,
                    lon: lng,
                    format: "json",
                    "accept-language": "vi",
                },
            });
            if (res.data) {
                // Parse a clean address: street/road + suburb/quarter + city
                const address = res.data.address;
                const road = address.road || address.pedestrian || "";
                const quarter = address.suburb || address.quarter || address.neighbourhood || "";
                const city = address.city || address.city_district || address.state || "";

                const cleanParts = [road, quarter, city].filter(Boolean);
                const cleanName = cleanParts.length > 0 ? cleanParts.join(", ") : res.data.display_name;
                setPlaceName(cleanName);
            }
        } catch (err) {
            console.error("Reverse geocoding failed:", err);
            setPlaceName(`Vị trí: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        }
    }, []);

    const handleMapClick = useCallback((lat: number, lng: number) => {
        setMarkerPos([lat, lng]);
        reverseGeocode(lat, lng);
    }, [reverseGeocode]);

    const handleSearch = async (e?: React.FormEvent | React.KeyboardEvent) => {
        e?.preventDefault();
        if (!searchQuery.trim()) return;
        setSearching(true);
        try {
            const res = await axios.get("https://nominatim.openstreetmap.org/search", {
                params: {
                    q: searchQuery + ", Vietnam",
                    format: "json",
                    limit: 5,
                    "accept-language": "vi",
                },
            });
            if (res.data && res.data.length > 0) {
                const first = res.data[0];
                const lat = parseFloat(first.lat);
                const lng = parseFloat(first.lon);
                setMarkerPos([lat, lng]);
                setMapCenter([lat, lng]);
                setPlaceName(first.display_name);
            }
        } catch (err) {
            console.error("Search failed:", err);
        } finally {
            setSearching(false);
        }
    };

    const handleYardSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const yardId = e.target.value;
        if (!yardId) return;
        const selected = yards.find((y) => y.yardId.toString() === yardId);
        if (selected && selected.latitude && selected.longitude) {
            const lat = Number(selected.latitude);
            const lng = Number(selected.longitude);
            setMarkerPos([lat, lng]);
            setMapCenter([lat, lng]);
            setPlaceName(selected.yardName + " - " + selected.address);
        }
    };

    if (!isClient || !L) {
        return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md px-4">
                <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 border border-gray-200 dark:border-gray-800 shadow-2xl flex flex-col items-center gap-3">
                    <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-gray-500 text-sm font-medium">Đang tải bản đồ định vị...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md px-4 py-6">
            <div className="w-full max-w-4xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden border border-gray-200 dark:border-gray-800 animate-in fade-in zoom-in duration-200 flex flex-col h-[85vh]">

                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-white/[0.02]">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            <MapPin className="w-5 h-5 text-brand-500" /> {title}
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">Tìm kiếm vị trí trên bản đồ, kéo/thả hoặc chọn bãi cảng định cấu hình</p>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-400 transition-colors">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Toolbar controls */}
                <div className="p-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/30 dark:bg-white/[0.01] grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Autocomplete address search bar */}
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleSearch();
                                    }
                                }}
                                placeholder="Nhập vị trí tìm kiếm (vd: Cảng Đình Vũ)..."
                                className="w-full h-10 rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent pl-9 pr-3 text-sm text-gray-900 dark:text-white outline-none focus:border-brand-500 placeholder:text-gray-400"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => handleSearch()}
                            disabled={searching}
                            className="px-4 h-10 rounded-lg bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-semibold text-sm transition-colors"
                        >
                            {searching ? "..." : "Tìm"}
                        </button>
                    </div>

                    {/* Quick-Select Yard */}
                    <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-gray-400 uppercase whitespace-nowrap">Chọn nhanh bãi cảng:</span>
                        <select
                            onChange={handleYardSelect}
                            className="flex-1 h-10 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 text-sm text-gray-800 dark:text-white outline-none focus:border-brand-500"
                        >
                            <option value="">— Chọn bãi của hệ thống —</option>
                            {yards.map((y) => (
                                <option
                                    key={y.yardId}
                                    value={y.yardId}
                                    disabled={!y.latitude || !y.longitude}
                                >
                                    {y.yardName} {(!y.latitude || !y.longitude) ? "(Chưa gán GPS)" : ""}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Map Display area */}
                <div className="flex-1 relative bg-gray-50 dark:bg-gray-950">
                    <MapContainer center={mapCenter} zoom={13} style={{ height: "100%", width: "100%" }}>
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        <Marker position={markerPos} />
                        <MapClickHandler onClick={handleMapClick} />
                        <MapController center={mapCenter} />
                    </MapContainer>
                </div>

                {/* Address and confirmation footer */}
                <div className="p-5 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-white/[0.02] flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1 space-y-1">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Địa điểm được chọn</span>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate max-w-lg">
                            {placeName || "Chưa xác định địa chỉ"}
                        </p>
                        <p className="text-xs text-gray-500">
                            GPS: {markerPos[0].toFixed(6)}, {markerPos[1].toFixed(6)}
                        </p>
                    </div>
                    <div className="flex gap-3 justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2 text-sm font-semibold text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
                        >
                            Huỷ
                        </button>
                        <button
                            type="button"
                            onClick={() => onConfirm(markerPos[0], markerPos[1], placeName)}
                            className="px-6 py-2 text-sm font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl transition-all shadow-lg shadow-brand-500/25"
                        >
                            Xác nhận vị trí
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
}
