import React from "react";
import { LENGTH_MAP, HEIGHT_MAP, TYPE_MAP } from "@/constants/isoMapping";
import { HelpCircle, Layers } from "lucide-react";

interface IsoSizeTypeHelpTableProps {
    value: string;
}

export default function IsoSizeTypeHelpTable({ value }: IsoSizeTypeHelpTableProps) {
    return (
        <div className="text-xs space-y-3 p-1 bg-white dark:bg-gray-900 w-full">
            {/* Quick Reference Title */}
            <div className="font-bold text-[11px] text-gray-800 dark:text-white flex items-center gap-1 border-b border-gray-100 dark:border-gray-800 pb-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-brand-500" />
                <span>Bảng tra cứu mã kích thước ISO 6346 chuẩn</span>
            </div>

            {/* 3 Columns Layout */}
            <div className="grid grid-cols-3 gap-3">
                {/* Column 1: Length Map */}
                <div className="space-y-1.5">
                    <div className="font-bold text-gray-800 dark:text-white border-b border-gray-100 dark:border-gray-800 pb-1 text-[10.5px]">
                        Ký tự 1: Chiều dài
                    </div>
                    <ul className="space-y-1 text-[10px] text-gray-600 dark:text-gray-400">
                        {Object.entries(LENGTH_MAP).map(([key, ft]) => (
                            <li key={key} className="flex justify-between border-b border-gray-50/50 dark:border-gray-800/30 pb-0.5">
                                <span className="font-bold text-brand-600 dark:text-brand-400">{key}</span>
                                <span>{ft} ft</span>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Column 2: Height Map */}
                <div className="space-y-1.5">
                    <div className="font-bold text-gray-800 dark:text-white border-b border-gray-100 dark:border-gray-800 pb-1 text-[10.5px]">
                        Ký tự 2: Chiều cao
                    </div>
                    <ul className="space-y-1 text-[10px] text-gray-600 dark:text-gray-400">
                        {Object.entries(HEIGHT_MAP).map(([key, ft]) => (
                            <li key={key} className="flex justify-between border-b border-gray-50/50 dark:border-gray-800/30 pb-0.5">
                                <span className="font-bold text-brand-600 dark:text-brand-400">{key}</span>
                                <span>{ft} ft</span>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Column 3: Type Map (Common types subset) */}
                <div className="space-y-1.5">
                    <div className="font-bold text-gray-800 dark:text-white border-b border-gray-100 dark:border-gray-800 pb-1 text-[10.5px]">
                        Ký tự 3-4: Loại cont
                    </div>
                    <ul className="space-y-1 text-[9px] text-gray-600 dark:text-gray-400 max-h-48 overflow-y-auto pr-0.5 scrollbar-thin">
                        {Object.entries(TYPE_MAP).map(([key, t]) => (
                            <li key={key} className="flex justify-between gap-1.5 border-b border-gray-50/50 dark:border-gray-800/30 pb-0.5" title={t.description}>
                                <span className="font-bold text-brand-600 dark:text-brand-400 shrink-0">{key}</span>
                                <span className="truncate max-w-[65px] text-right">
                                    {t.category === "Reefer" ? "Lạnh" : t.category}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* Common Codes */}
            <div className="bg-brand-50/20 dark:bg-brand-500/5 p-2 rounded-lg border border-brand-100/30 text-[10px] space-y-1 mt-1">
                <div className="font-bold text-gray-800 dark:text-white flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-brand-500" />
                    <span>Mã thông dụng ở cảng</span>
                </div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-gray-600 dark:text-gray-400">
                    <div>• <strong className="text-gray-900 dark:text-white">22G1</strong>: 20ft Thường</div>
                    <div>• <strong className="text-gray-900 dark:text-white">45G1</strong>: 45ft Thường</div>
                    <div>• <strong className="text-gray-900 dark:text-white">40HC</strong>: 40ft Cao (HC)</div>
                    <div>• <strong className="text-gray-950 dark:text-white">40R0</strong>: 40ft Lạnh (Reefer)</div>
                </div>
            </div>
        </div>
    );
}
