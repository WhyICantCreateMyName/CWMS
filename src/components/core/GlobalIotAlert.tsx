"use client";
import React, { useMemo, useRef, useEffect } from "react";
import { useIotDeviceStatus } from "@/hooks/useIotDevice";
import { useAuthContext } from "@/context/AuthContext";
import { AlertCircle, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function GlobalIotAlert() {
  const { user } = useAuthContext();
  const { data: iotStatus } = useIotDeviceStatus();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const hasWarning = useMemo(() => {
    return iotStatus?.some(s => s.isWarning) || false;
  }, [iotStatus]);

  const warningDevices = useMemo(() => {
    return iotStatus?.filter(d => d.isWarning) || [];
  }, [iotStatus]);

  useEffect(() => {
    if (!audioRef.current && typeof window !== "undefined") {
      audioRef.current = new Audio("/mp3/alarm.mp3");
      audioRef.current.addEventListener("timeupdate", function () {
        if (this.currentTime >= 3) {
          this.currentTime = 0;
          this.play().catch(() => { });
        }
      });
    }

    const checkMute = () => {
      const isMuted = localStorage.getItem("alert-muted") === "true";
      if (hasWarning && !isMuted) {
        audioRef.current?.play().catch(() => { });
      } else {
        audioRef.current?.pause();
      }
    };

    checkMute();
    window.addEventListener("storage", checkMute);
    const interval = setInterval(checkMute, 1000);

    return () => {
      audioRef.current?.pause();
      window.removeEventListener("storage", checkMute);
      clearInterval(interval);
    };
  }, [hasWarning]);

  const getPosText = (device: any) => {
    try {
      if (!device.occupiedPos) return "N/A";
      const pos = typeof device.occupiedPos === "string"
        ? JSON.parse(device.occupiedPos)
        : device.occupiedPos;
      return `B${pos.bay}-R${pos.row}-T${pos.tier}`;
    } catch (e) {
      return device.occupiedPos?.toString() || "N/A";
    }
  }

  if (user?.role?.roleName === "Admin") return null;
  if (warningDevices.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 max-w-sm w-full animate-in fade-in slide-in-from-right-10 duration-500">
      <div className="flex items-center justify-between mb-1">
        <span className="flex items-center gap-2 text-xs font-bold text-error-500 bg-error-50 dark:bg-error-500/10 px-3 py-1 rounded-full border border-error-200 dark:border-error-500/20 shadow-sm">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-error-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-error-500"></span>
          </span>
          PHÁT HIỆN {warningDevices.length} SỰ CỐ
        </span>
      </div>

      <div className="max-h-[70vh] overflow-y-auto space-y-3 pr-1">
        {warningDevices.map((device) => (
          <div 
            key={device.macAddress}
            className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-white/[0.05] rounded-2xl shadow-[0_20px_50px_rgba(239,68,68,0.15)] overflow-hidden flex flex-col transition-all hover:shadow-[0_20px_50px_rgba(239,68,68,0.25)]"
          >
            <div className="p-4 flex gap-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 flex items-center justify-center bg-error-50 dark:bg-error-500/10 rounded-xl text-error-500">
                  <AlertCircle className="w-7 h-7" />
                </div>
              </div>
              <div className="flex-grow">
                <h4 className="text-[13px] font-black text-error-600 dark:text-error-400 uppercase tracking-widest mb-1">
                  Cháy / Quá nhiệt
                </h4>
                <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
                  Container <span className="font-bold text-gray-900 dark:text-white">{device.containerIsoCode}</span>
                  <br />
                  Vị trí: <span className="font-medium">{device.blockName || "N/A"} - {getPosText(device)}</span>
                </p>
              </div>
            </div>
            
            <Link 
              href={`/dispatcher/yard?yardId=${device.yardId}&blockId=${device.blockId}`}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-error-500 text-white text-[11px] font-black uppercase tracking-widest hover:bg-error-600 transition-all group"
            >
              ĐI TỚI VỊ TRÍ SỰ CỐ
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
