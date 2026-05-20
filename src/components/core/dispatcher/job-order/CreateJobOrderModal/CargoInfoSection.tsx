import React from "react";
import { CargoTypeInterface, ContractInterface, JobOrderInterface, YardInterface } from "@/types";

const SIZE_TYPE_OPTIONS = ["20G1", "40HC", "45G1"];

interface CargoInfoSectionProps {
    form: JobOrderInterface.CreateJobOrder;
    isEdit: boolean;
    isReadOnly: boolean;
    cargoTypes: CargoTypeInterface.CargoType[];
    yards: YardInterface.Yard[];
    contracts: ContractInterface.Contract[];
    blocks: any[] | undefined;
    handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

export default function CargoInfoSection({
    form,
    isEdit,
    isReadOnly,
    cargoTypes,
    yards,
    contracts,
    blocks,
    handleChange,
}: CargoInfoSectionProps) {
    return (
        <div className="space-y-5">
            <div className="flex items-center gap-2 mb-2">
                <span className="flex items-center justify-center w-6 h-6 rounded bg-brand-500 text-white text-xs font-bold">1</span>
                <h4 className="font-semibold text-gray-800 dark:text-white/90">Thông tin hàng hóa</h4>
            </div>

            <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                    Mã Container (ISO 6346) <span className="text-red-500">*</span>
                </label>
                <input
                    name="isoCode"
                    maxLength={11}
                    value={form.isoCode}
                    onChange={handleChange}
                    autoComplete="off"
                    disabled={isEdit}
                    placeholder="VD: MSKU6035212"
                    className="w-full h-11 rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent px-4 text-sm font-medium text-gray-900 dark:text-white outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 placeholder:text-gray-400 transition-all uppercase disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-500"
                />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Loại</label>
                    <select
                        name="sizeType"
                        value={form.sizeType}
                        disabled={form.jobType === "GATEOUT" || isReadOnly}
                        onChange={handleChange}
                        className="w-full h-11 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 text-sm text-gray-800 dark:text-white outline-none focus:border-brand-500 disabled:opacity-50 disabled:bg-gray-100"
                    >
                        {SIZE_TYPE_OPTIONS.map((s) => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Trọng lượng (Tấn)</label>
                    <input
                        type="number"
                        name="cargoWeight"
                        value={form.cargoWeight}
                        onChange={handleChange}
                        disabled={isReadOnly}
                        className="w-full h-11 rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent px-4 text-sm text-gray-900 dark:text-white outline-none focus:border-brand-500 transition-all disabled:bg-gray-100"
                    />
                </div>
            </div>

            <div className="flex items-center mt-6">
                <input
                    type="checkbox"
                    id="isReefer"
                    name="isReefer"
                    checked={form.isReefer || false}
                    onChange={(e) => handleChange({ target: { name: "isReefer", value: e.target.checked } } as any)}
                    disabled={form.jobType !== "GATEIN" || isReadOnly}
                    className="w-5 h-5 rounded border-gray-300 text-brand-500 focus:ring-brand-500 disabled:opacity-50"
                />
                <label htmlFor="isReefer" className="ml-3 block text-sm font-semibold text-gray-800 dark:text-white cursor-pointer select-none">
                    Cắm lạnh
                </label>
            </div>

            <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Loại hàng hoá</label>
                <select
                    name="typeId"
                    value={form.typeId ?? ""}
                    onChange={handleChange}
                    disabled={form.jobType !== "GATEIN" || isReadOnly}
                    className="w-full h-11 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 text-sm text-gray-800 dark:text-white outline-none focus:border-brand-500 disabled:opacity-50 disabled:bg-gray-100"
                >
                    <option value="">— Chưa phân loại —</option>
                    {cargoTypes && cargoTypes.length > 0 && cargoTypes.map((t) => (
                        <option key={t.typeId} value={t.typeId}>{t.type}</option>
                    ))}
                </select>
            </div>

            {form.jobType === "GATEIN" && (
                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5 font-semibold">
                        Hạn lưu bãi
                    </label>
                    <input
                        type="datetime-local"
                        name="storageDeadline"
                        value={form.storageDeadline ? new Date(form.storageDeadline).toISOString().slice(0, 16) : ""}
                        onChange={handleChange}
                        disabled={isReadOnly}
                        className="w-full h-11 rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent px-4 text-sm font-medium text-gray-900 dark:text-white outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 transition-all disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-500"
                    />
                    <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                        *Để trống nếu muốn áp dụng hạn lưu bãi miễn phí mặc định theo hợp đồng.
                    </p>
                </div>
            )}

            {/* Dynamic Yard / Block destination selector depending on job type */}
            {form.jobType === "GATEIN" && (
                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Bãi gửi đến (Đích)</label>
                    <select
                        name="yardId"
                        value={form.yardId ?? ""}
                        onChange={handleChange}
                        disabled={isReadOnly}
                        className="w-full h-11 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 text-sm text-gray-800 dark:text-white outline-none focus:border-brand-500 disabled:bg-gray-100"
                    >
                        <option value="">— Chọn bãi đích —</option>
                        {yards.map((y) => (
                            <option key={y.yardId} value={y.yardId}>{y.yardName}</option>
                        ))}
                    </select>
                </div>
            )}

            {form.jobType === "REPOSITION" && (
                <div className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Bãi hiện tại (Không thể sửa)</label>
                        <select
                            name="yardId"
                            value={form.yardId ?? ""}
                            disabled={true}
                            className="w-full h-11 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 px-3 text-sm text-gray-500 outline-none cursor-not-allowed opacity-80"
                        >
                            <option value="">— Tự động điền theo container —</option>
                            {yards.map((y) => (
                                <option key={y.yardId} value={y.yardId}>{y.yardName}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Block gửi đến (Đích) <span className="text-red-500">*</span></label>
                        <select
                            name="blockId"
                            value={form.blockId ?? ""}
                            onChange={handleChange}
                            disabled={!form.yardId || isReadOnly}
                            className="w-full h-11 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 text-sm text-gray-800 dark:text-white outline-none focus:border-brand-500 disabled:bg-gray-100 disabled:opacity-50"
                        >
                            <option value="">{form.yardId ? "— Chọn Block đích —" : "— Nhập mã container để lấy bãi trước —"}</option>
                            {blocks && blocks.map((b) => (
                                <option key={b.blockId} value={b.blockId}>{b.blockName}</option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            {form.jobType === "GATEOUT" && (
                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Bãi lấy hàng (Xuất phát)</label>
                    <select
                        name="yardId"
                        value={form.yardId ?? ""}
                        disabled={true}
                        className="w-full h-11 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-55 dark:bg-gray-800/50 px-3 text-sm text-gray-500 outline-none cursor-not-allowed opacity-80"
                    >
                        <option value="">— Tự động điền theo container —</option>
                        {yards.map((y) => (
                            <option key={y.yardId} value={y.yardId}>{y.yardName}</option>
                        ))}
                    </select>
                </div>
            )}

            <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Hợp đồng đối tác</label>
                <select
                    name="contractId"
                    value={form.contractId}
                    onChange={handleChange}
                    disabled={isReadOnly}
                    className="w-full h-11 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 text-sm text-gray-800 dark:text-white outline-none focus:border-brand-500 disabled:bg-gray-100 dark:disabled:bg-gray-800"
                >
                    <option value="">— Chọn hợp đồng áp dụng —</option>
                    {contracts.map((c) => (
                        <option key={c.contractId} value={c.contractId}>{c.contractNumber}</option>
                    ))}
                </select>
            </div>
        </div>
    );
}
