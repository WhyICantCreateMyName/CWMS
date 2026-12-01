import React, { useState, useEffect } from "react";
import { JobOrderInterface } from "@/types";
import { BlockApi } from "@/services";
import { Toast } from "@/context/ToastContext";
import { LoadingSpinner } from "@/context/LoadingContext";

interface RepositionMapSectionProps {
    form: JobOrderInterface.CreateJobOrder;
    setForm: React.Dispatch<React.SetStateAction<JobOrderInterface.CreateJobOrder>>;
    isReadOnly: boolean;
    blocks?: any[];
}

export default function RepositionMapSection({
    form,
    setForm,
    isReadOnly,
    blocks,
}: RepositionMapSectionProps) {
    const [topTierMap, setTopTierMap] = useState<any>(null);
    const [isLoadingMap, setIsLoadingMap] = useState(false);

    useEffect(() => {
        if (form.jobType === "REPOSITION" && form.blockId) {
            const fetchTopTierMap = async () => {
                setIsLoadingMap(true);
                try {
                    const res = await BlockApi.getBlockTopTierMap(form.blockId!);
                    if (res.data) {
                        setTopTierMap(res.data);
                    }
                } catch (error) {
                    console.error("Failed to fetch top-tier map:", error);
                } finally {
                    setIsLoadingMap(false);
                }
            };
            fetchTopTierMap();
        } else {
            setTopTierMap(null);
        }
    }, [form.blockId, form.jobType]);

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2 mb-2">
                <span className="flex items-center justify-center w-6 h-6 rounded bg-brand-500 text-white text-xs font-bold">3</span>
                <h4 className="font-semibold text-gray-800 dark:text-white/90">Vị trí đích</h4>
            </div>

            <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Chọn Block</label>
                <select
                    name="blockId"
                    value={form.blockId ?? ""}
                    onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : undefined;
                        setForm(prev => ({
                            ...prev,
                            blockId: val,
                            occupiedPos: undefined // Reset vị trí cũ khi chuyển block
                        }));
                    }}
                    disabled={isReadOnly}
                    className="w-full h-11 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 text-sm text-gray-800 dark:text-white outline-none focus:border-brand-500 disabled:bg-gray-100 font-semibold"
                >
                    <option value="">— Hãy chọn Block —</option>
                    {blocks?.map((b) => (
                        <option key={b.blockId} value={b.blockId}>{b.blockName} ({b.preferredSizeTeu} TEU)</option>
                    ))}
                </select>
            </div>

            {isLoadingMap ? (
                <div className="py-6 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
                    <LoadingSpinner message="Đang tải thông tin block" className="min-h-0 py-2" />
                </div>
            ) : topTierMap ? (
                (() => {
                    const isMixedTeuBlock = topTierMap.preferredSizeTeu === 1;
                    const oddBays = Array.from({ length: topTierMap.maxBays }, (_, i) => i + 1).filter(b => b % 2 === 1);
                    const rows = Array.from({ length: topTierMap.maxRows }, (_, i) => i + 1);

                    const slotMap = new Map();
                    topTierMap.slots?.forEach((s: any) => {
                        slotMap.set(`${s.bay}-${s.row}`, s);
                    });

                    const headerCols = (() => {
                        if (!isMixedTeuBlock) {
                            return Array.from({ length: topTierMap.maxBays }, (_, i) => i + 1).map(b => ({
                                key: `hdr-${b}`,
                                label: `B${b < 10 ? `0${b}` : b}`,
                                is40ft: false,
                                width: "w-9 text-[9px] font-black text-gray-400 dark:text-gray-600 text-center"
                            }));
                        }

                        const mergedEvenBays = new Set<number>();
                        rows.forEach(row => {
                            oddBays.forEach((leftOdd) => {
                                const evenBay = leftOdd + 1;
                                const slot = slotMap.get(`${evenBay}-${row}`);
                                if (evenBay % 4 === 2 && slot && slot.status === "Occupied") {
                                    mergedEvenBays.add(evenBay);
                                }
                            });
                        });

                        const headers: any[] = [];
                        let i = 0;
                        while (i < oddBays.length) {
                            const leftOdd = oddBays[i];
                            const evenBay = leftOdd + 1;
                            const rightOdd = leftOdd + 2;
                            if (evenBay % 4 === 2 && oddBays.includes(rightOdd) && mergedEvenBays.has(evenBay)) {
                                headers.push({
                                    key: `hdr-${evenBay}`,
                                    label: `B${leftOdd < 10 ? `0${leftOdd}` : leftOdd}·B${rightOdd < 10 ? `0${rightOdd}` : rightOdd}`,
                                    is40ft: true,
                                    width: "w-[78px] text-center text-[8px] font-black text-brand-400 whitespace-nowrap",
                                });
                                i += 2;
                            } else {
                                headers.push({
                                    key: `hdr-${leftOdd}`,
                                    label: `B${leftOdd < 10 ? `0${leftOdd}` : leftOdd}`,
                                    is40ft: false,
                                    width: "w-9 text-[9px] font-bold text-gray-300 text-center",
                                });
                                i += 1;
                            }
                        }
                        return headers;
                    })();

                    const buildColumns = (row: number) => {
                        if (!isMixedTeuBlock) {
                            return Array.from({ length: topTierMap.maxBays }, (_, i) => i + 1).map(b => ({
                                key: `${b}-${row}`,
                                is40ft: false,
                                bay: b,
                            }));
                        }

                        const cols: any[] = [];
                        let i = 0;
                        while (i < oddBays.length) {
                            const leftOdd = oddBays[i];
                            const evenBay = leftOdd + 1;
                            const rightOdd = leftOdd + 2;
                            const slot = slotMap.get(`${evenBay}-${row}`);

                            const has40ft =
                                evenBay % 4 === 2 &&
                                oddBays.includes(rightOdd) &&
                                slot && slot.status === "Occupied";

                            if (has40ft) {
                                cols.push({ key: `${evenBay}-${row}`, is40ft: true, bay: evenBay });
                                i += 2;
                            } else {
                                cols.push({ key: `${leftOdd}-${row}`, is40ft: false, bay: leftOdd });
                                i += 1;
                            }
                        }
                        return cols;
                    };

                    return (
                        <div className="flex flex-col gap-4 p-5 bg-gray-50/50 dark:bg-white/[0.02] border border-gray-100 dark:border-gray-800 rounded-2xl">
                            <div className="flex items-center justify-between text-xs font-bold text-gray-400">
                                <span>MẶT CẮT LỚP</span>
                                <span className="text-brand-500 font-extrabold uppercase">{topTierMap.blockName}</span>
                            </div>

                            <div className="overflow-x-auto pb-2">
                                <div className="min-w-max flex flex-col gap-1.5">
                                    {/* Header Bays */}
                                    <div className="flex ml-10 gap-1.5">
                                        {headerCols.map((h: any) => (
                                            <div key={h.key} className={h.width}>
                                                {h.label}
                                            </div>
                                        ))}
                                    </div>

                                    {/* Rows with Slots */}
                                    {rows.map((r) => {
                                        const cols = buildColumns(r);
                                        return (
                                            <div key={r} className="flex items-center gap-1.5">
                                                <div className="w-10 text-[10px] font-black text-gray-400 dark:text-gray-600 text-right pr-2">R{r}</div>
                                                <div className="flex gap-1.5">
                                                    {cols.map((col: any) => {
                                                        const b = col.bay;
                                                        const slot = slotMap.get(`${b}-${r}`);

                                                        if (!slot) return null;

                                                        const isDisabled = slot.isDisabled;
                                                        const isFull = slot.isFull;
                                                        const isOccupied = slot.status === "Occupied";
                                                        const isPending = slot.status === "PENDING" || slot.status === "IN_PROGRESS";
                                                        const currentPos = form.occupiedPos ? JSON.parse(form.occupiedPos) : null;
                                                        const isSelected = currentPos && currentPos.bay === b && currentPos.row === r;

                                                        let bgClass = "bg-gray-100/50 hover:bg-brand-50 dark:bg-gray-800/40 dark:hover:bg-brand-500/10 hover:border-brand-500/50 cursor-pointer";
                                                        let borderClass = "border border-gray-200 dark:border-gray-800";
                                                        let textElement = null;

                                                        if (isDisabled) {
                                                            bgClass = "bg-red-50/20 dark:bg-red-950/10 cursor-not-allowed opacity-40";
                                                            borderClass = "border border-dashed border-red-200 dark:border-red-900/50";
                                                        } else if (isOccupied) {
                                                            bgClass = "bg-emerald-500/90 hover:bg-emerald-600 cursor-pointer shadow-sm shadow-emerald-500/10";
                                                            borderClass = "border border-emerald-600";
                                                            textElement = <span className="text-[7px] font-black text-white">{slot.tier}T</span>;
                                                        } else if (isPending) {
                                                            bgClass = "bg-amber-400 hover:bg-amber-500 cursor-pointer shadow-sm shadow-amber-500/10";
                                                            borderClass = "border border-amber-500";
                                                            textElement = <span className="text-[7px] font-black text-white">{slot.tier}T</span>;
                                                        }

                                                        if (isSelected) {
                                                            borderClass = "border-2 border-brand-500 ring-2 ring-brand-500/30 scale-105 z-10";
                                                        }

                                                        const widthClass = col.is40ft ? "w-[78px]" : "w-9";

                                                        return (
                                                            <div
                                                                key={col.key}
                                                                onClick={() => {
                                                                    if (isDisabled || isReadOnly) return;
                                                                    if (isFull) {
                                                                        Toast.show({
                                                                            title: "Vị trí đã đầy",
                                                                            message: `Cột Bay ${b} - Row ${r} đã xếp đủ số tầng tối đa (${topTierMap.maxTiers}).`,
                                                                            variant: "error"
                                                                        });
                                                                        return;
                                                                    }
                                                                    setForm(prev => ({
                                                                        ...prev,
                                                                        occupiedPos: JSON.stringify({
                                                                            bay: b,
                                                                            row: r,
                                                                            tier: slot.targetTier
                                                                        })
                                                                    }));
                                                                }}
                                                                title={isDisabled ? "Vô hiệu hóa" : `${col.is40ft ? "Ô 40ft" : "Ô 20ft"} (Bay ${b} - Row ${r})\nTầng hiện tại: ${slot.tier}/${topTierMap.maxTiers}\nISO: ${slot.isoCode || "Trống"}\nTầng tiếp theo có thể xếp: ${slot.targetTier}`}
                                                                className={`relative h-9 rounded-lg flex items-center justify-center font-bold text-xs transition-all ${widthClass} ${bgClass} ${borderClass}`}
                                                            >
                                                                {textElement}
                                                                {col.is40ft && isOccupied && (
                                                                    <span className="absolute left-1 text-[7px] font-black text-white/85 tracking-wider uppercase select-none">40</span>
                                                                )}
                                                                {isSelected && (
                                                                    <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-[8px] font-extrabold text-white shadow-sm ring-2 ring-white">
                                                                        {slot.targetTier}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Legend for 2D View */}
                            <div className="flex flex-wrap gap-4 mt-2 pt-3 border-t border-gray-100 dark:border-gray-800 text-[10px] font-bold text-gray-500">
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3.5 h-3.5 rounded bg-gray-100 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-800"></div>
                                    <span>SẴN SÀNG</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3.5 h-3.5 rounded bg-emerald-500 flex items-center justify-center text-[7px] text-white font-black">2T</div>
                                    <span>CÓ HÀNG</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3.5 h-3.5 rounded bg-amber-400 flex items-center justify-center text-[7px] text-white font-black">3T</div>
                                    <span>CÓ LỆNH CHỜ</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3.5 h-3.5 rounded border border-dashed border-red-200 bg-red-50/20 dark:bg-red-950/10"></div>
                                    <span>CẤM ĐẶT</span>
                                </div>
                                {form.occupiedPos && (
                                    <div className="flex items-center gap-1.5 ml-auto text-brand-500">
                                        <span className="font-extrabold uppercase">ĐÃ CHỌN ĐÍCH:</span>
                                        <span className="px-2 py-0.5 bg-brand-500/10 rounded-full font-black">
                                            B{JSON.parse(form.occupiedPos).bay}-R{JSON.parse(form.occupiedPos).row}-T{JSON.parse(form.occupiedPos).tier}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })()
            ) : (
                <div className="flex flex-col items-center justify-center py-10 gap-2 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl text-gray-400">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                    </svg>
                    <span className="text-xs font-semibold">Vui lòng chọn Block để xem bản đồ mặt cắt 2D</span>
                </div>
            )}
        </div>
    );
}
