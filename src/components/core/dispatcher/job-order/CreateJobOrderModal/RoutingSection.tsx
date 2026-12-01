import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { JobOrderInterface, YardInterface } from "@/types";
import { useRoute } from "@/hooks/useMap";
import MapPicker from "../MapPicker";

const MiniRouteMap = dynamic(() => import("../MiniRouteMap"), { ssr: false });

interface RoutingSectionProps {
    form: JobOrderInterface.CreateJobOrder;
    setForm: React.Dispatch<React.SetStateAction<JobOrderInterface.CreateJobOrder>>;
    isReadOnly: boolean;
    yards: YardInterface.Yard[];
}

export default function RoutingSection({
    form,
    setForm,
    isReadOnly,
    yards,
}: RoutingSectionProps) {
    const [mapPickerTarget, setMapPickerTarget] = useState<"start" | "end" | null>(null);
    const { data: routeData } = useRoute(form.startLat, form.startLng, form.endLat, form.endLng);

    useEffect(() => {
        if (routeData) {
            const coordsStr = JSON.stringify(routeData.coords);
            if (form.routeGeometry !== coordsStr || form.routeDistanceM !== routeData.distanceM) {
                setForm(prev => ({
                    ...prev,
                    routeGeometry: coordsStr,
                    routeDistanceM: routeData.distanceM
                }));
            }
        }
    }, [routeData, form.routeGeometry, form.routeDistanceM, setForm]);

    const handleMapConfirm = (lat: number, lng: number, name: string) => {
        if (mapPickerTarget === "start") {
            setForm(prev => ({
                ...prev,
                startLat: lat,
                startLng: lng,
                startName: name
            }));
        } else if (mapPickerTarget === "end") {
            setForm(prev => ({
                ...prev,
                endLat: lat,
                endLng: lng,
                endName: name
            }));
        }
        setMapPickerTarget(null);
    };

    return (
        <div className="space-y-5">
            <div className="flex items-center gap-2 mb-4">
                <span className="flex items-center justify-center w-6 h-6 rounded bg-brand-500 text-white text-xs font-bold">3</span>
                <h4 className="font-semibold text-gray-800 dark:text-white/90">Hành trình & Định tuyến</h4>
            </div>

            <div className="space-y-3">
                {/* Start Point */}
                <div className="p-3.5 rounded-xl border border-gray-150 dark:border-gray-850 bg-gray-50/50 dark:bg-white/[0.01] flex items-center justify-between gap-3 shadow-sm hover:border-gray-300 dark:hover:border-gray-700 transition-all">
                    <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 block mb-0.5">Xuất phát</span>
                        <span className="text-sm font-semibold text-gray-800 dark:text-white/80 truncate block">
                            {form.startName || "Chọn điểm xuất phát trên bản đồ"}
                        </span>
                    </div>
                    {!isReadOnly && (
                        <button
                            type="button"
                            onClick={() => setMapPickerTarget("start")}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 hover:bg-brand-100 dark:bg-brand-500/10 dark:hover:bg-brand-500/20 text-brand-600 dark:text-brand-400 rounded-lg text-xs font-bold transition-all shadow-sm border border-brand-100/50 dark:border-brand-500/20 active:scale-95 shrink-0"
                        >
                            Chọn
                        </button>
                    )}
                </div>

                {/* Connection Line Divider */}
                <div className="flex justify-center -my-2.5 relative z-10">
                    <div className="w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center text-xs shadow-md select-none">
                        ⬇️
                    </div>
                </div>

                {/* End Point */}
                <div className="p-3.5 rounded-xl border border-gray-150 dark:border-gray-850 bg-gray-50/50 dark:bg-white/[0.01] flex items-center justify-between gap-3 shadow-sm hover:border-gray-300 dark:hover:border-gray-700 transition-all">
                    <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 block mb-0.5">Đích đến</span>
                        <span className="text-sm font-semibold text-gray-800 dark:text-white/80 truncate block">
                            {form.endName || "Chọn điểm đến trên bản đồ"}
                        </span>
                    </div>
                    {!isReadOnly && (
                        <button
                            type="button"
                            onClick={() => setMapPickerTarget("end")}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 hover:bg-brand-100 dark:bg-brand-500/10 dark:hover:bg-brand-500/20 text-brand-600 dark:text-brand-400 rounded-lg text-xs font-bold transition-all shadow-sm border border-brand-100/50 dark:border-brand-500/20 active:scale-95 shrink-0"
                        >
                            Chọn
                        </button>
                    )}
                </div>

                {/* Live Route Preview Header */}
                <div className="flex items-center justify-between mt-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Xem trước</span>
                    {form.routeGeometry && (
                        <span className="text-[9px] bg-brand-500/10 dark:bg-brand-500/20 text-brand-500 font-extrabold px-2 py-0.5 rounded-full animate-pulse uppercase tracking-wider">
                            OSRM Path Loaded
                        </span>
                    )}
                </div>

                {/* Mini Map Preview */}
                <MiniRouteMap
                    startLat={form.startLat}
                    startLng={form.startLng}
                    endLat={form.endLat}
                    endLng={form.endLng}
                    routeGeometry={form.routeGeometry}
                />
            </div>

            {mapPickerTarget && (
                <MapPicker
                    title={mapPickerTarget === "start" ? "Chọn vị trí Điểm xuất phát" : "Chọn vị trí Điểm đến"}
                    initialLat={mapPickerTarget === "start" ? form.startLat : form.endLat}
                    initialLng={mapPickerTarget === "start" ? form.startLng : form.endLng}
                    initialName={mapPickerTarget === "start" ? form.startName : form.endName}
                    yards={yards}
                    onConfirm={handleMapConfirm}
                    onClose={() => setMapPickerTarget(null)}
                />
            )}
        </div>
    );
}
