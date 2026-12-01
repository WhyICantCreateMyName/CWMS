import React, { useState } from "react";
import { CargoTypeInterface, ContractInterface, JobOrderInterface, YardInterface } from "@/types";
import { Toast } from "@/context/ToastContext";
import { parseIsoSizeType } from "@/constants/isoMapping";
import IsoSizeTypeHelpTable from "../../../container/IsoSizeTypeHelpTable";
import { CheckCircle, XCircle, Search, X } from "lucide-react";
import { SearchDropdown } from "@/components/ui/dropdown/SearchDropdown";
import { useContracts, useContractDetail } from "@/hooks/useContract";
import { isValidContainerISO6346 } from "@/utils";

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
    const [showHelp, setShowHelp] = useState(false);
    const isValid = !!parseIsoSizeType(form.sizeType || "");

    const [contractKeyword, setContractKeyword] = useState("");
    const { data: fetchedContractData } = useContracts({
        page: 1,
        keyword: contractKeyword || undefined
    });
    const { data: selectedContract } = useContractDetail(form.contractId || "");
    const baseContracts = contractKeyword ? (fetchedContractData?.data || []) : (contracts || []);
    const displayContracts = [...baseContracts];
    if (selectedContract && !displayContracts.some(c => c.contractId === selectedContract.contractId)) {
        displayContracts.push(selectedContract);
    }

    const handleSizeTypeBlur = () => {
        if (form.sizeType && !isValid) {
            Toast.show({
                title: "Cảnh báo mã kích thước",
                message: `Mã kích thước container "${form.sizeType}" không tồn tại trong hệ thống. Vui lòng kiểm tra lại bảng tra cứu!`,
                variant: "error"
            });
        }
    };

    const handleSizeTypeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const uppercaseVal = e.target.value.toUpperCase();
        handleChange({
            target: {
                name: "sizeType",
                value: uppercaseVal
            }
        } as any);
    };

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
                <div className="relative">
                    <input
                        name="isoCode"
                        maxLength={11}
                        value={form.isoCode}
                        onChange={handleChange}
                        autoComplete="off"
                        disabled={isEdit}
                        placeholder="VD: MSKU6035212"
                        className="w-full h-11 rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent pl-4 pr-10 text-sm font-medium text-gray-900 dark:text-white outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 placeholder:text-gray-400 transition-all uppercase disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-500"
                    />
                    {form.isoCode && form.isoCode.length === 11 && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center cursor-help group">
                            {isValidContainerISO6346(form.isoCode) ? (
                                <>
                                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                                    <span className="absolute bottom-full mb-2 hidden group-hover:block bg-gray-800 text-white text-[10px] px-2 py-1 rounded shadow-lg whitespace-nowrap z-50 animate-in fade-in duration-150">
                                        Mã hợp lệ theo chuẩn ISO 6346
                                    </span>
                                </>
                            ) : (
                                <>
                                    <XCircle className="w-5 h-5 text-rose-500" />
                                    <span className="absolute bottom-full mb-2 hidden group-hover:block bg-gray-800 text-white text-[10px] px-2 py-1 rounded shadow-lg whitespace-nowrap z-50 animate-in fade-in duration-150">
                                        Sai chuẩn kiểm tra ISO 6346
                                    </span>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Mã ISO Kích thước</label>
                    <div className="relative">
                        <input
                            type="text"
                            name="sizeType"
                            maxLength={4}
                            placeholder="VD: 22G1"
                            value={form.sizeType || ""}
                            disabled={form.jobType === "GATEOUT" || isReadOnly}
                            onChange={handleSizeTypeChange}
                            onBlur={handleSizeTypeBlur}
                            className="w-full h-11 rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent pl-4 pr-10 text-sm text-gray-900 dark:text-white outline-none focus:border-brand-500 placeholder:text-gray-400 uppercase transition-all disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-500"
                        />
                        <button
                            type="button"
                            onClick={() => setShowHelp(!showHelp)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center transition-colors"
                            title="Nhấp để tra cứu chi tiết"
                        >
                            {form.sizeType ? (
                                isValid ? (
                                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                                ) : (
                                    <XCircle className="w-5 h-5 text-rose-500" />
                                )
                            ) : (
                                <Search className="w-5 h-5 text-gray-400 hover:text-gray-600" />
                            )}
                        </button>
                    </div>

                    {showHelp && (
                        <div className="absolute left-0 z-50 mt-2 w-80 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xl rounded-xl p-2 text-left animate-in fade-in duration-200">
                            <div className="flex justify-between items-center px-1 mb-1.5 border-b border-gray-100 dark:border-gray-800 pb-1.5">
                                <span className="font-bold text-xs text-gray-800 dark:text-white flex items-center gap-1">
                                    <Search className="w-3.5 h-3.5 text-brand-500" /> Tra cứu mã kích thước ISO
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setShowHelp(false)}
                                    className="text-gray-400 hover:text-gray-650"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <IsoSizeTypeHelpTable value={form.sizeType || ""} />
                        </div>
                    )}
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
            {form.jobType !== "REPOSITION" && (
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
            )}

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

            {form.jobType !== "REPOSITION" && (
                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Hợp đồng đối tác</label>
                    <SearchDropdown
                        items={displayContracts}
                        value={form.contractId || ""}
                        onChange={(val) => {
                            handleChange({
                                target: {
                                    name: "contractId",
                                    value: val
                                }
                            } as any);
                        }}
                        placeholder="— Chọn hợp đồng áp dụng —"
                        searchPlaceholder="Tìm số hợp đồng, tên đối tác..."
                        onSearchChange={(q) => setContractKeyword(q)}
                        getOptionLabel={(c) => `${c.contractNumber}${c.customer?.companyName ? ` (${c.customer.companyName})` : ""}`}
                        getOptionValue={(c) => c.contractId}
                        getFilteredItems={(items) => items}
                        disabled={isReadOnly}
                    />
                </div>
            )}
        </div>
    );
}
