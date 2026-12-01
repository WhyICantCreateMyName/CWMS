import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface MiniRouteMapProps {
    startLat?: number;
    startLng?: number;
    endLat?: number;
    endLng?: number;
    routeGeometry?: string;
}

// Automatically fits map bounds to show start, end, and the polyline
function MapBoundsUpdater({ path, start, end }: { path: [number, number][]; start?: [number, number]; end?: [number, number] }) {
    const map = useMap();

    useEffect(() => {
        const points: L.LatLng[] = [];
        if (path && path.length > 0) {
            path.forEach(p => points.push(L.latLng(p[0], p[1])));
        } else {
            if (start && !isNaN(start[0]) && !isNaN(start[1])) points.push(L.latLng(start[0], start[1]));
            if (end && !isNaN(end[0]) && !isNaN(end[1])) points.push(L.latLng(end[0], end[1]));
        }

        if (points.length > 0) {
            try {
                const bounds = L.latLngBounds(points);
                map.fitBounds(bounds, { padding: [30, 30] });
            } catch (e) {
                console.error("Failed to fit bounds:", e);
            }
        }
    }, [path, start, end, map]);

    return null;
}

export default function MiniRouteMap({ startLat, startLng, endLat, endLng, routeGeometry }: MiniRouteMapProps) {
    const [path, setPath] = useState<[number, number][]>([]);

    useEffect(() => {
        if (routeGeometry) {
            try {
                const coords = JSON.parse(routeGeometry); // array of [lng, lat]
                if (Array.isArray(coords) && coords.length > 0) {
                    // OSRM [lng, lat] -> Leaflet [lat, lng]
                    const parsedPath = coords.map((c: any) => [parseFloat(c[1]), parseFloat(c[0])] as [number, number]);
                    setPath(parsedPath);
                } else {
                    setPath([]);
                }
            } catch (e) {
                console.error("Failed to parse routeGeometry:", e);
                setPath([]);
            }
        } else {
            setPath([]);
        }
    }, [routeGeometry]);

    const hasStart = startLat !== undefined && startLng !== undefined && !isNaN(startLat) && !isNaN(startLng);
    const hasEnd = endLat !== undefined && endLng !== undefined && !isNaN(endLat) && !isNaN(endLng);

    // Dynamic marker divIcons
    const startIcon = L.divIcon({
        html: '<div class="w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white shadow-lg animate-pulse"></div>',
        className: 'custom-leaflet-marker',
        iconSize: [14, 14],
        iconAnchor: [7, 7]
    });

    const endIcon = L.divIcon({
        html: '<div class="w-3.5 h-3.5 rounded-full bg-rose-500 border-2 border-white shadow-lg"></div>',
        className: 'custom-leaflet-marker',
        iconSize: [14, 14],
        iconAnchor: [7, 7]
    });

    const defaultCenter: [number, number] = [20.8651, 106.6838]; // Haiphong Port area

    return (
        <div className="w-full h-48 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800 shadow-inner relative z-10">
            <MapContainer
                center={hasStart ? [startLat!, startLng!] : defaultCenter}
                zoom={13}
                style={{ width: "100%", height: "100%" }}
                zoomControl={false}
                attributionControl={false}
            >
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {hasStart && (
                    <Marker position={[startLat!, startLng!]} icon={startIcon} />
                )}

                {hasEnd && (
                    <Marker position={[endLat!, endLng!]} icon={endIcon} />
                )}

                {path.length > 0 && (
                    <Polyline
                        positions={path}
                        pathOptions={{
                            color: "#3B82F6",
                            weight: 5,
                            opacity: 0.85,
                            lineJoin: "round"
                        }}
                    />
                )}

                <MapBoundsUpdater
                    path={path}
                    start={hasStart ? [startLat!, startLng!] : undefined}
                    end={hasEnd ? [endLat!, endLng!] : undefined}
                />
            </MapContainer>
        </div>
    );
}
