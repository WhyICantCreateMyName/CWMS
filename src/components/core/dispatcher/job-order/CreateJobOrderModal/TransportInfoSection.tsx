import React from "react";
import { JobOrderInterface, UserInterface } from "@/types";
import { SearchDropdown } from "@/components/ui/dropdown/SearchDropdown";

interface TransportInfoSectionProps {
    form: JobOrderInterface.CreateJobOrder;
    handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
    isReadOnly: boolean;
    drivers: UserInterface.User[];
    transportType: "internal" | "external";
    handleTransportTypeChange: (type: "internal" | "external") => void;
    onSearchChange?: (q: string) => void;
}

const JOB_TYPE_OPTIONS = [
    { value: "GATEIN", label: "Nhập bãi" },
    { value: "GATEOUT", label: "Xuất bãi" },
    { value: "REPOSITION", label: "Di chuyển" },
];

export default function TransportInfoSection({
    form,
    handleChange,
    isReadOnly,
    drivers,
    transportType,
    handleTransportTypeChange,
    onSearchChange,
}: TransportInfoSectionProps) {
    return (
        <div className="space-y-5">
            <div className="flex items-center gap-2 mb-2">
                <span className="flex items-center justify-center w-6 h-6 rounded bg-brand-500 text-white text-xs font-bold">2</span>
                <h4 className="font-semibold text-gray-800 dark:text-white/90">Phương tiện vận chuyển</h4>
            </div>

            <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Loại lệnh</label>
                <select
                    name="jobType"
                    value={form.jobType}
                    onChange={handleChange}
                    disabled={isReadOnly}
                    className="w-full h-11 rounded-lg border-2 border-brand-100 dark:border-brand-500/20 bg-brand-50/30 dark:bg-brand-500/5 px-3 text-sm font-semibold text-brand-600 dark:text-brand-400 outline-none focus:border-brand-500 disabled:bg-gray-100"
                >
                    {JOB_TYPE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                </select>
            </div>

            {form.jobType !== "REPOSITION" ? (
                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">Hình thức vận tải</label>
                    <div className="flex bg-gray-100/80 dark:bg-gray-800 rounded-lg p-1">
                        <button
                            type="button"
                            disabled={isReadOnly}
                            onClick={() => handleTransportTypeChange("internal")}
                            className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-semibold rounded-md transition-all ${transportType === "internal" ? "bg-white dark:bg-gray-700 shadow text-brand-600 dark:text-brand-400" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                            </svg>
                            Xe Nội Bộ
                        </button>
                        <button
                            type="button"
                            disabled={isReadOnly}
                            onClick={() => handleTransportTypeChange("external")}
                            className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-semibold rounded-md transition-all ${transportType === "external" ? "bg-white dark:bg-gray-700 shadow text-blue-600 dark:text-blue-400" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            Xe Ngoài
                        </button>
                    </div>
                </div>
            ) : null}

            {form.jobType !== "REPOSITION" && transportType === "external" ? (
                <div className="p-4 rounded-xl border border-blue-100 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-800/50">
                    <div className="flex items-start gap-3">
                        <div className="p-1.5 rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-800/40 dark:text-blue-400">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <div>
                            <h5 className="font-semibold text-blue-900 dark:text-blue-200 text-sm">Xác thực qua Email</h5>
                            <p className="text-xs text-blue-800/80 dark:text-blue-300/80 mt-1 leading-relaxed">
                                Hệ thống sẽ tự động gửi <strong className="font-bold">Mã xác nhận</strong> về Email của khách hàng (dựa trên Hợp đồng đã chọn). Tài xế/Nhà xe bên thứ 3 sẽ dùng mã này xuất trình tại cổng.
                            </p>
                        </div>
                    </div>
                </div>
            ) : (
                <>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Lái xe nhận lệnh</label>
                        <SearchDropdown
                            items={drivers}
                            value={form.driverId || ""}
                            onChange={(val) => {
                                handleChange({
                                    target: {
                                        name: "driverId",
                                        value: val
                                    }
                                } as any);
                            }}
                            placeholder="— Chọn lái xe nhận lệnh —"
                            searchPlaceholder="Tìm lái xe theo tên, số điện thoại..."
                            onSearchChange={onSearchChange}
                            getOptionLabel={(d) => `${d.fullName}${d.phone ? ` (${d.phone})` : ""}`}
                            getOptionValue={(d) => d.driver?.driverId || ""}
                            disabled={isReadOnly}
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Số hiệu phương tiện</label>
                        {form.driverId ? (
                            (() => {
                                const selectedDriver = drivers.find(d => d.driver?.driverId === form.driverId || d.userId === form.driverId);
                                const vehicle = selectedDriver?.vehicle;
                                if (vehicle) {
                                    return (
                                        <div className="flex items-center h-11 px-3 border border-emerald-200 dark:border-emerald-950/30 bg-emerald-50/50 dark:bg-emerald-950/10 rounded-lg text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
                                            <span className="flex-1">{vehicle.licensePlate} ({vehicle.vehicleType})</span>
                                            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">Nội bộ</span>
                                        </div>
                                    );
                                } else {
                                    return (
                                        <div className="flex items-center h-11 px-3 border border-amber-200 dark:border-amber-950/30 bg-amber-50/50 dark:bg-amber-950/10 rounded-lg text-amber-800 dark:text-amber-300 text-sm">
                                            <span className="flex-1 italic">Tài xế chưa được gán xe!</span>
                                            <span className="text-xs font-medium text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/40 px-2 py-0.5 rounded-full">Cảnh báo</span>
                                        </div>
                                    );
                                }
                            })()
                        ) : (
                            <div className="flex items-center h-11 px-3 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-lg text-gray-400 text-sm italic">
                                — Hãy chọn tài xế trước —
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
