"use client";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import axios from "axios";
import { useJobOrders } from "@/hooks/useJobOrders";
import "leaflet/dist/leaflet.css";

// Load Map component dynamically to avoid SSR issues with Leaflet
const MapContainer = dynamic(() => import("react-leaflet").then((mod) => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then((mod) => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then((mod) => mod.Marker), { ssr: false });
const Popup = dynamic(() => import("react-leaflet").then((mod) => mod.Popup), { ssr: false });
const Polyline = dynamic(() => import("react-leaflet").then((mod) => mod.Polyline), { ssr: false });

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
  const { data: activeJobsData } = useJobOrders({ status: "IN_PROGRESS,PICKED_UP,GATE_CHECKED,YARD_CHECKED", limit: 100 });
  const activeJobs = useMemo(() => activeJobsData?.data || [], [activeJobsData]);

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

  // Combined Job Route info containing polyline paths and matching driver positions
  const jobRoutes = useMemo(() => {
    return activeJobs.map((job) => {
      let path: [number, number][] = [];
      if (job.routeGeometry) {
        try {
          const coords = JSON.parse(job.routeGeometry);
          if (Array.isArray(coords) && coords.length > 0) {
            path = coords.map((c: any) => [parseFloat(c[1]), parseFloat(c[0])] as [number, number]);
          }
        } catch (e) {
          console.error("Failed to parse routeGeometry for job:", job.jobId, e);
        }
      }

      const matchedLoc = locations.find((l) => l.userId === job.driver?.userId);
      const hasStart = job.startLat !== null && job.startLat !== undefined && job.startLng !== null && job.startLng !== undefined && !isNaN(job.startLat) && !isNaN(job.startLng) && job.startLat !== 0;
      const currentLoc = matchedLoc
        ? ([matchedLoc.lat, matchedLoc.lng] as [number, number])
        : (hasStart ? ([job.startLat, job.startLng] as [number, number]) : null);

      return {
        jobId: job.jobId,
        jobType: job.jobType,
        status: job.status,
        isoCode: job.container?.isoCode || "N/A",
        licensePlate: job.vehicle?.licensePlate || "N/A",
        driverName: job.driver?.fullName || "Tài xế",
        driverId: job.driver?.userId,
        startLat: job.startLat,
        startLng: job.startLng,
        startName: job.startName || "Điểm xuất phát",
        endLat: job.endLat,
        endLng: job.endLng,
        endName: job.endName || "Điểm hạ hàng",
        path,
        currentLoc,
        hasGps: !!matchedLoc,
        speed: matchedLoc?.speed || 0,
        timestamp: matchedLoc?.timestamp,
      };
    });
  }, [activeJobs, locations]);

  // Tracked drivers that are currently NOT on any active IN_PROGRESS job
  const idleDrivers = useMemo(() => {
    return locations.filter((loc) => {
      return !activeJobs.some((job) => job.driver?.userId === loc.userId);
    });
  }, [locations, activeJobs]);

  // Custom dynamic creators for Start & End markers to replace simple dots
  const createStartIcon = useCallback((startName: string) => {
    if (!L) return null;
    return L.divIcon({
      className: 'bg-transparent border-none',
      html: `
        <div class="flex flex-col items-center justify-end w-[110px] h-[45px] select-none">
          <!-- Sleek Mini Start Badge -->
          <div class="flex items-center gap-0.5 px-1.5 py-0.5 bg-emerald-500 text-white border border-emerald-400 rounded shadow-md text-[8px] font-extrabold tracking-wide truncate max-w-[100px] leading-tight">
            <svg class="w-2 h-2 shrink-0 stroke-[2.5]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17V3"/><path d="m6 11 6 6 6-6"/><path d="M19 21H5"/></svg>
            <span class="truncate">NHẬN: ${startName}</span>
          </div>
          <!-- Tiny pointer -->
          <div class="w-1 h-1 bg-emerald-500 rotate-45 -mt-[2.5px] z-10"></div>
          <!-- Emerald Pulse Dot -->
          <div class="relative w-2.5 h-2.5 -mt-[1px] z-20 flex items-center justify-center">
            <div class="w-2 h-2 bg-emerald-500 rounded-full border border-white dark:border-gray-900 shadow-sm"></div>
            <div class="absolute w-3.5 h-3.5 bg-emerald-400 rounded-full animate-ping opacity-75 -z-10"></div>
          </div>
        </div>
      `,
      iconSize: [110, 45],
      iconAnchor: [55, 43],
    });
  }, [L]);

  const createEndIcon = useCallback((endName: string) => {
    if (!L) return null;
    return L.divIcon({
      className: 'bg-transparent border-none',
      html: `
        <div class="flex flex-col items-center justify-end w-[110px] h-[45px] select-none">
          <!-- Sleek Mini End Badge -->
          <div class="flex items-center gap-0.5 px-1.5 py-0.5 bg-rose-500 text-white border border-rose-400 rounded shadow-md text-[8px] font-extrabold tracking-wide truncate max-w-[100px] leading-tight">
            <svg class="w-2 h-2 shrink-0 stroke-[2.5]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m18 9-6-6-6 6"/><path d="M12 3v14"/><path d="M5 21h14"/></svg>
            <span class="truncate">HẠ: ${endName}</span>
          </div>
          <!-- Tiny pointer -->
          <div class="w-1 h-1 bg-rose-500 rotate-45 -mt-[2.5px] z-10"></div>
          <!-- Rose Solid Dot -->
          <div class="w-2 h-2 bg-rose-500 rounded-full border border-white dark:border-gray-900 shadow-sm -mt-[1px] z-20"></div>
        </div>
      `,
      iconSize: [110, 45],
      iconAnchor: [55, 43],
    });
  }, [L]);

  const createActiveDriverIcon = useCallback((driverName: string, licensePlate: string, isoCode: string, hasGps: boolean = true) => {
    if (!L) return null;
    const statusColor = hasGps ? "bg-indigo-600 dark:bg-indigo-500 animate-pulse" : "bg-gray-400 dark:bg-gray-500";

    // Lucide Package icon for hasGps, Lucide Clock icon for non-Gps
    const statusTextHtml = hasGps
      ? `<div class="flex items-center gap-0.5"><svg class="w-2 h-2 shrink-0 stroke-[2.5]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M11 21.98a1 1 0 0 0 1 0L21 17a1 1 0 0 0 .5-.87V7.13a1 1 0 0 0-.5-.87L12 1.3a1 1 0 0 0-1 0L2 6.26a1 1 0 0 0-.5.87v9a1 1 0 0 0 .5.87Z"/><path d="M12 22.08V12"/><path d="m21.5 7-9.5 5.5L2.5 7"/><path d="M12 12.5 21.5 7"/></svg><span class="truncate">${isoCode}</span></div>`
      : `<div class="flex items-center gap-0.5 text-gray-500"><svg class="w-2 h-2 shrink-0 stroke-[2.5]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg><span class="truncate">Chờ chạy (Chưa GPS)</span></div>`;

    const cardBorder = hasGps ? "border-indigo-200 dark:border-indigo-900/60" : "border-gray-300 dark:border-gray-700";
    const titleColor = hasGps ? "text-gray-800 dark:text-gray-100" : "text-gray-500 dark:text-gray-400";
    const pillBg = hasGps ? "bg-white/95 dark:bg-gray-900/95" : "bg-gray-100/95 dark:bg-gray-800/95";

    return L.divIcon({
      className: 'bg-transparent border-none',
      html: `
        <div class="flex flex-col items-center justify-end w-[120px] h-[58px] select-none">
          <!-- Sleek Floating Infocard (Ultra-compact) -->
          <div class="flex items-stretch ${pillBg} border ${cardBorder} rounded-lg shadow-lg overflow-hidden w-[112px] h-[38px] transition-transform hover:scale-105 duration-200">
            <!-- Left Status Strip -->
            <div class="w-1 ${statusColor}"></div>
            <!-- Card Info -->
            <div class="flex-1 flex flex-col justify-center px-1.5 py-0.5 min-w-0">
              <div class="text-[9px] font-extrabold ${titleColor} truncate leading-tight">${driverName}</div>
              <div class="flex flex-col gap-0.5 mt-0.5">
                <!-- Lucide Truck icon -->
                <div class="flex items-center gap-0.5 text-[7.5px] font-bold text-gray-500 dark:text-gray-400 truncate leading-none">
                  <svg class="w-2 h-2 shrink-0 stroke-[2.5]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2Z"/><path d="M19 18h2a1 1 0 0 0 1-1v-5.5a1 1 0 0 0-.5-.87L18 7.5a1 1 0 0 0-.5-.13H16"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>
                  <span class="truncate">${licensePlate}</span>
                </div>
                <div class="text-[7.5px] font-extrabold ${hasGps ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-500'} truncate leading-none">${statusTextHtml}</div>
              </div>
            </div>
          </div>
          
          <!-- Tiny triangle connector -->
          <div class="w-1.5 h-1.5 bg-white dark:bg-gray-900 border-r border-b ${cardBorder} rotate-45 -mt-[3px] z-10"></div>
          
          <!-- Small indicator dot at anchor -->
          <div class="relative w-2 h-2 -mt-[2px] z-20 flex items-center justify-center">
            <div class="w-2 h-2 ${hasGps ? "bg-indigo-600" : "bg-gray-400"} rounded-full border border-white dark:border-gray-900 shadow-sm"></div>
            ${hasGps ? `<div class="absolute w-4 h-4 bg-indigo-400 dark:bg-indigo-500 rounded-full animate-ping opacity-75 -z-10"></div>` : ""}
          </div>
        </div>
      `,
      iconSize: [120, 58],
      iconAnchor: [60, 56],
    });
  }, [L]);

  const createIdleDriverIcon = useCallback((driverName: string) => {
    if (!L) return null;
    return L.divIcon({
      className: 'bg-transparent border-none',
      html: `
        <div class="flex flex-col items-center justify-end w-[100px] h-[50px] select-none">
          <!-- Compact Idle Card -->
          <div class="flex items-stretch bg-white/95 dark:bg-gray-900/95 border border-amber-200 dark:border-amber-900/40 rounded-lg shadow-md overflow-hidden w-[90px] h-[30px] opacity-90 transition-transform hover:scale-105 duration-200">
            <!-- Left amber strip -->
            <div class="w-1 bg-amber-500 dark:bg-amber-400"></div>
            <!-- Card Info -->
            <div class="flex-1 flex flex-col justify-center px-1.5 py-0.5 min-w-0">
              <div class="text-[8.5px] font-extrabold text-gray-700 dark:text-gray-200 truncate leading-tight">${driverName}</div>
              <div class="flex items-center gap-0.5 text-[7.5px] font-bold text-amber-600 dark:text-amber-400 leading-none mt-0.5">
                <svg class="w-2 h-2 shrink-0 stroke-[2.5]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                <span>Sẵn sàng</span>
              </div>
            </div>
          </div>
          
          <!-- Tiny triangle pointer -->
          <div class="w-1.5 h-1.5 bg-white dark:bg-gray-900 border-r border-b border-amber-200 dark:border-amber-900/40 rotate-45 -mt-[3px] z-10"></div>
          
          <!-- Small indicator dot -->
          <div class="relative w-1.5 h-1.5 -mt-[2px] z-20 flex items-center justify-center">
            <div class="w-1.5 h-1.5 bg-amber-500 rounded-full border border-white dark:border-gray-900 shadow-sm"></div>
          </div>
        </div>
      `,
      iconSize: [100, 50],
      iconAnchor: [50, 48],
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
          <h2 className="text-xl font-bold text-gray-800 dark:text-white/90">Bản đồ điều phối & Giám sát lộ trình</h2>
          <p className="text-sm text-gray-500 mt-1">Theo dõi vị trí tài xế và lộ trình các lệnh đang thực hiện</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 rounded-full">
            <span className="h-2 w-2 rounded-full bg-indigo-600 animate-pulse"></span>
            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
              {jobRoutes.length} Lệnh đang chạy
            </span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 dark:bg-amber-500/10 border border-amber-100 dark:border-amber-500/20 rounded-full">
            <span className="h-2 w-2 rounded-full bg-amber-500"></span>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              {idleDrivers.length} Tài xế sẵn sàng
            </span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-800 shadow-sm h-[75vh]">
        <MapContainer center={center} zoom={14} style={{ height: "100%", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {jobRoutes.map((route) => {
            const hasStart = route.startLat !== null && route.startLat !== undefined && route.startLng !== null && route.startLng !== undefined && !isNaN(route.startLat) && !isNaN(route.startLng) && route.startLat !== 0;
            const hasEnd = route.endLat !== null && route.endLat !== undefined && route.endLng !== null && route.endLng !== undefined && !isNaN(route.endLat) && !isNaN(route.endLng) && route.endLat !== 0;

            let remainingPath = route.path;
            let deviationSegment: [number, number][] | null = null;
            let isDeviated = false;

            if (route.currentLoc && route.path.length > 0) {
              let closestIndex = 0;
              let minDistance = Infinity;
              const [cLat, cLng] = route.currentLoc;

              for (let i = 0; i < route.path.length; i++) {
                const [pLat, pLng] = route.path[i];
                const dist = Math.pow(pLat - cLat, 2) + Math.pow(pLng - cLng, 2);
                if (dist < minDistance) {
                  minDistance = dist;
                  closestIndex = i;
                }
              }

              const closestNode = route.path[closestIndex];
              const distToRoute = Math.sqrt(Math.pow(closestNode[0] - cLat, 2) + Math.pow(closestNode[1] - cLng, 2));

              if (distToRoute > 0.0001) {
                isDeviated = true;
                deviationSegment = [route.currentLoc, closestNode];
                remainingPath = route.path.slice(closestIndex);
              } else {
                remainingPath = [route.currentLoc, ...route.path.slice(closestIndex + 1)];
              }
            }

            const statusUpper = route.status?.toUpperCase() || "";
            const isGateInPastStart = route.jobType === 'GATEIN' && ['PICKED_UP', 'GATE_CHECKED', 'COMPLETED'].includes(statusUpper);
            const isGateOutPastStart = route.jobType === 'GATEOUT' && ['PICKED_UP', 'COMPLETED'].includes(statusUpper);
            const shouldShowStart = hasStart && !isGateInPastStart && !isGateOutPastStart;

            return (
              <React.Fragment key={route.jobId}>
                {remainingPath.length > 0 && (
                  <Polyline
                    positions={remainingPath}
                    pathOptions={{
                      color: "#4F46E5",
                      weight: 5,
                      opacity: 0.85,
                      lineJoin: "round",
                    }}
                  />
                )}

                {isDeviated && deviationSegment && (
                  <Polyline
                    positions={deviationSegment}
                    pathOptions={{
                      color: "#6366F1",
                      weight: 4,
                      opacity: 0.8,
                      dashArray: "6, 6",
                      lineJoin: "round",
                    }}
                  />
                )}

                {shouldShowStart && (
                  <Marker position={[route.startLat!, route.startLng!]} icon={createStartIcon(route.startName)}>
                    <Popup>
                      <div className="p-1">
                        <span className="font-bold text-gray-700 text-xs uppercase">Điểm nhận:</span>
                        <p className="text-sm font-semibold text-gray-900 mt-0.5">{route.startName}</p>
                        <p className="text-[10px] text-gray-500 mt-1">Lệnh: {route.jobType} ({route.jobId.substring(0, 8)})</p>
                      </div>
                    </Popup>
                  </Marker>
                )}

                {/* 3. Destination Point Marker (Sleek Always-Visible Label Card) */}
                {hasEnd && (
                  <Marker position={[route.endLat!, route.endLng!]} icon={createEndIcon(route.endName)}>
                    <Popup>
                      <div className="p-1">
                        <span className="font-bold text-gray-700 text-xs uppercase">Điểm hạ hàng:</span>
                        <p className="text-sm font-semibold text-gray-900 mt-0.5">{route.endName}</p>
                        <p className="text-[10px] text-gray-500 mt-1">Lệnh: {route.jobType} ({route.jobId.substring(0, 8)})</p>
                      </div>
                    </Popup>
                  </Marker>
                )}

                {/* 4. Active Driver Current Position Marker */}
                {route.currentLoc && (
                  <Marker
                    position={route.currentLoc}
                    icon={createActiveDriverIcon(route.driverName, route.licensePlate, route.isoCode, route.hasGps)}
                    zIndexOffset={1000} // Sit on top of start/end markers
                  >
                    <Popup>
                      <div className="p-2 min-w-[160px] space-y-1">
                        <h4 className="font-bold text-gray-900 border-b border-gray-100 pb-1 mb-1">
                          Tài xế: {route.driverName}
                        </h4>
                        <div className="space-y-1 text-xs text-gray-600">
                          <p>Trạng thái: <span className="font-bold text-indigo-600">{route.hasGps ? "Đang di chuyển" : "Chờ xuất phát (Chưa chạy/Mất định vị)"}</span></p>
                          <p>Lệnh: <span className="font-semibold text-gray-800">{route.jobType}</span></p>
                          <p>Container: <span className="font-semibold text-gray-800">{route.isoCode}</span></p>
                          <p>Biển số xe: <span className="font-semibold text-gray-800">{route.licensePlate}</span></p>
                          <p>Vận tốc: <span className="font-bold text-brand-500">{route.speed.toFixed(1)} km/h</span></p>
                          <p>Cập nhật: {route.timestamp ? new Date(route.timestamp).toLocaleTimeString() : "Bây giờ"}</p>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                )}
              </React.Fragment>
            );
          })}

          {/* Draw Idle Drivers without any active jobs */}
          {idleDrivers.map((loc) => (
            <Marker
              key={loc.userId}
              position={[loc.lat, loc.lng]}
              icon={createIdleDriverIcon(loc.fullName || loc.userId)}
            >
              <Popup>
                <div className="p-2 min-w-[140px]">
                  <h4 className="font-bold text-gray-900 border-b border-gray-100 pb-1 mb-1">
                    {loc.fullName || loc.userId}
                  </h4>
                  <div className="space-y-1 text-xs text-gray-600">
                    <p className="text-amber-600 font-bold">Trạng thái: Sẵn sàng nhận lệnh</p>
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
