"use client";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import axios from "axios";
import "leaflet/dist/leaflet.css";

// Load Map component dynamically to avoid SSR issues with Leaflet
const MapContainer = dynamic(() => import("react-leaflet").then((mod) => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then((mod) => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then((mod) => mod.Marker), { ssr: false });
const Popup = dynamic(() => import("react-leaflet").then((mod) => mod.Popup), { ssr: false });

// Fix for default marker icons in Leaflet + React
const LeafletIconFix = () => {
  const [L, setL] = useState<any>(null);
  useEffect(() => {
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
  return null;
};

const center: [number, number] = [20.8651, 106.6838]; // Hải Phòng Port area

export default function YardMap() {
  const [locations, setLocations] = useState<any[]>([]);
  const [isClient, setIsClient] = useState(false);
  const [L, setL] = useState<any>(null);

  useEffect(() => {
    setIsClient(true);
    import("leaflet").then((leaflet) => {
      setL(leaflet);
    });
  }, []);

  const fetchLocations = useCallback(async () => {
    try {
      const response = await axios.get("https://tracker.thanhcanghaiphong.online/locations");
      setLocations(response.data);
    } catch (error) {
      console.error("Error fetching locations:", error);
    }
  }, []);

  useEffect(() => {
    fetchLocations();
    const interval = setInterval(fetchLocations, 5000);
    return () => clearInterval(interval);
  }, [fetchLocations]);

  // Create custom icon for markers
  const createCustomIcon = useCallback((userId: string, fullName: string) => {
    if (!L) return null;
    
    return L.divIcon({
      className: 'custom-driver-marker',
      html: `
        <div class="flex flex-col items-center">
          <div class="w-4 h-4 bg-brand-500 border-2 border-white rounded-full shadow-lg animate-pulse"></div>
          <div class="mt-1 px-2 py-0.5 bg-white/90 dark:bg-gray-800/90 rounded-md shadow-sm border border-gray-100 dark:border-gray-700">
            <span class="text-[10px] font-bold text-gray-700 dark:text-gray-200 whitespace-nowrap">${fullName || userId}</span>
          </div>
        </div>
      `,
      iconSize: [0, 0], // Allow container to grow based on HTML
      iconAnchor: [20, 20], // Center the icon
    });
  }, [L]);

  if (!isClient || !L) {
    return (
      <div className="flex items-center justify-center h-[75vh] bg-gray-50 dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-500 text-sm font-medium">Đang khởi tạo bản đồ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-white/90">Theo dõi tài xế thời gian thực</h2>
          <p className="text-sm text-gray-500 mt-1">Bản đồ bãi container Hải Phòng</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 dark:bg-green-500/10 border border-green-100 dark:border-green-500/20 rounded-full">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
          <span className="text-xs font-bold text-green-600 dark:text-green-400 uppercase tracking-wider">
            {locations.length} Tài xế trực tuyến
          </span>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-800 shadow-sm h-[75vh]">
        <MapContainer center={center} zoom={14} style={{ height: "100%", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {locations.map((loc) => (
            <Marker 
              key={loc.userId} 
              position={[loc.lat, loc.lng]}
              icon={createCustomIcon(loc.userId, loc.fullName)}
            >
              <Popup>
                <div className="p-1 min-w-[120px]">
                  <h4 className="font-bold text-gray-900 mb-1">Tài xế: {loc.fullName || loc.userId}</h4>
                  <div className="space-y-1 text-xs text-gray-600">
                    <p>Vận tốc: <span className="font-medium text-brand-500">{loc.speed?.toFixed(1) || 0} km/h</span></p>
                    <p>Cập nhật: {new Date(loc.timestamp).toLocaleTimeString()}</p>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
