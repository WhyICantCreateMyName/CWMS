import React, { useState } from "react";
import { AlertTriangle, ArrowRight, Ban, Loader2, Plug, Receipt, Package } from "lucide-react";
import Link from "next/link";

interface SlotProps {
    bay: number;
    row: number;
    tier: number;
    exception?: any;
    slotData?: {
        status: "Occupied" | "PENDING" | "IN_PROGRESS" | "GATE_CHECKED" | "PICKED_UP";
        isoCode: string;
        isPlaceholder?: boolean;
    };
    warningInfo?: any;
    inventories: any[];
    setBillingLedgerId: (id: string | null) => void;
    is40ft?: boolean;
    /** Physical odd bay numbers flanking this 40ft slot */
    oddBayLeft?: number;
    oddBayRight?: number;
}

export default function Slot({ bay, row, tier, exception, slotData, warningInfo, inventories, setBillingLedgerId, is40ft, oddBayLeft, oddBayRight }: SlotProps) {
    const [isHovered, setIsHovered] = useState(false);
    const [rect, setRect] = useState<{ top: number; left: number; width: number } | null>(null);

    const isDisabled = exception?.type === "DISABLED";
    const isReefer = exception?.type === "REEFER_ONLY";
    const isOccupied = slotData?.status === "Occupied";
    const isPending = slotData?.status === "PENDING" || slotData?.status === "IN_PROGRESS" || slotData?.status === "GATE_CHECKED" || slotData?.status === "PICKED_UP";
    const isPlaceholder = slotData?.isPlaceholder;
    const isEmpty = !isOccupied && !isPending && !isDisabled;

    const handleMouseEnter = (e: React.MouseEvent) => {
        const r = e.currentTarget.getBoundingClientRect();
        setRect({ top: r.top, left: r.left, width: r.width });
        setIsHovered(true);
    };

    let slotClasses = "cursor-pointer ";
    if (isDisabled) {
        slotClasses += "border-2 border-dashed border-red-200 bg-red-50/30 dark:border-red-900/30 dark:bg-red-900/10 cursor-not-allowed opacity-50";
    } else {
        if (isPlaceholder) {
            slotClasses += "animate-pulse ";
        }

        slotClasses += isOccupied ? "bg-success-500 shadow-sm " :
            isPending ? "bg-warning-400 " :
                isReefer ? "bg-blue-50/50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 " :
                    "bg-gray-50/50 dark:bg-gray-800/30 hover:bg-brand-50 dark:hover:bg-brand-500/10 ";

        if (isReefer) {
            slotClasses += "border-[2px] border-blue-500 dark:border-blue-400 shadow-[inset_0_0_4px_rgba(59,130,246,0.5)] ";
        } else if (is40ft && isOccupied) {
            slotClasses += "border border-success-600 border-l-4 border-l-success-700 ";
        } else {
            slotClasses += isOccupied ? "border border-success-600 " :
                isPending ? "border border-warning-400 " :
                    is40ft && isEmpty ? "border border-dashed border-gray-300 dark:border-gray-600 " :
                        "border border-gray-100 dark:border-gray-800 hover:border-brand-500/50 ";
        }

        if (warningInfo) slotClasses += "animate-heartbeat ";
    }

    const fmt = (n: number) => `B${n < 10 ? `0${n}` : n}`;
    const posLabel = is40ft && oddBayLeft && oddBayRight
        ? `${fmt(oddBayLeft)}·${fmt(oddBayRight)}-R${row}-T${tier} (40ft)`
        : `${fmt(bay)}-R${row}-T${tier}`;

    return (
        <div
            onMouseEnter={handleMouseEnter}
            onMouseLeave={() => setIsHovered(false)}
            className={`group relative w-full h-8 rounded-sm transition-all flex items-center justify-center hover:z-50 ${slotClasses} ${isPlaceholder ? 'cursor-wait' : ''}`}
        >
            {is40ft && isOccupied && !isPlaceholder && (
                <span className="absolute left-1.5 text-[7px] font-black text-white/80 tracking-wider uppercase select-none">40</span>
            )}
            {is40ft && isEmpty && !isPlaceholder && !isDisabled && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-[calc(100%-8px)] h-[1px] bg-gray-200 dark:bg-gray-700 opacity-60" />
                </div>
            )}

            {isHovered && rect && (
                <div
                    className="fixed z-[100] bg-gray-900/95 backdrop-blur-md text-white text-[10px] px-3 py-2 rounded-xl whitespace-nowrap shadow-2xl border border-white/10 w-max transition-all duration-150 flex flex-col gap-2 pointer-events-auto"
                    style={{
                        top: row === 1 ? rect.top + 32 : rect.top,
                        left: rect.left + rect.width / 2,
                        transform: row === 1 ? "translateX(-50%)" : "translate(-50%, -100%)",
                        paddingTop: row === 1 ? "12px" : "8px",
                        paddingBottom: row === 1 ? "8px" : "12px",
                        marginTop: row === 1 ? "-8px" : "0",
                        marginBottom: row === 1 ? "0" : "-8px",
                    }}
                >
                    <div className="flex flex-col">
                        <span className="font-bold text-gray-400 text-[9px] uppercase tracking-wider">Vị trí: {posLabel}</span>
                        {is40ft && (
                            <span className="text-brand-400 text-[9px] font-bold flex items-center gap-1">
                                <Package size={10} /> Ô 40ft / 45ft (2 TEU)
                            </span>
                        )}
                        {isDisabled && <span className="text-red-400 font-bold"> (CẤM ĐẶT)</span>}
                        {isReefer && <span className="text-blue-400 font-bold flex items-center gap-1"><Plug size={10} /> Nguồn Lạnh</span>}

                        {isPlaceholder ? (
                            <div className="flex items-center gap-2 mt-1 text-brand-400 animate-pulse">
                                <Loader2 size={12} className="animate-spin" />
                                <span className="font-bold">Đang tải dữ liệu...</span>
                            </div>
                        ) : (
                            <>
                                {slotData?.isoCode && <span className="text-brand-400 font-black">Container: {slotData.isoCode}</span>}
                                {warningInfo && <span className="text-red-500 font-bold animate-pulse">CẢNH BÁO: {warningInfo.warningMessage}</span>}
                                {slotData?.status === "GATE_CHECKED" && <span className="text-warning-400 italic"> (Chờ hạ bãi)</span>}
                                {slotData?.status === "PICKED_UP" && <span className="text-warning-400 italic"> (Đang di chuyển)</span>}
                                {(slotData?.status === "PENDING" || slotData?.status === "IN_PROGRESS") && <span className="text-warning-400 italic"> (Đang di chuyển)</span>}
                            </>
                        )}
                    </div>
                    {isOccupied && !isPlaceholder && (
                        <div className="flex gap-2 mt-1">
                            <Link
                                href={`/dispatcher/job-order?create=GATEOUT&iso=${slotData?.isoCode}`}
                                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-1.5 px-2.5 rounded-lg text-[9px] flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-orange-500/20"
                            >
                                <ArrowRight size={10} />
                                Xuất kho
                            </Link>
                            <Link
                                href={`/dispatcher/${slotData?.isoCode}/track-log`}
                                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-bold py-1.5 px-2.5 rounded-lg text-[9px] flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-blue-500/20"
                            >
                                <ArrowRight size={10} />
                                Lịch sử
                            </Link>
                        </div>
                    )}
                </div>
            )}

            {isDisabled && <Ban size={12} className="text-red-300 dark:text-red-800" />}
            {warningInfo && <AlertTriangle size={14} className="text-white animate-heartbeat" />}
            {isReefer && !isOccupied && !isPending && <Plug size={12} className="text-blue-400 dark:text-blue-600 opacity-60" />}
            {isPlaceholder && <Loader2 size={12} className="text-white/50 animate-spin" />}
            {!isDisabled && !isOccupied && !isPending && !isReefer && !isPlaceholder && (
                <div className="w-full h-full opacity-0 group-hover:opacity-100 border-2 border-brand-500/20 rounded-sm scale-95 transition-transform"></div>
            )}
        </div>
    );
}