import { useState, useEffect } from "react";
import axios from "axios";
import constants from "@/constants";
import { JobOrderInterface, UserInterface, VehicleInterface, YardInterface } from "@/types";
import { YardApi } from "@/services";

const JOB_TYPE_OPTIONS = [
    { value: "GateIn", label: "🟢 Nhập bãi (GateIn)" },
    { value: "GateOut", label: "🔴 Xuất bãi (GateOut)" },
    { value: "Reposition", label: "🔄 Di chuyển (Repostion)" },
];

const SIZE_TYPE_OPTIONS = ["20G1", "40HC", "45G1"];

const MOCK_CONTRACTS = [
    { id: "C001", name: "Công ty Tiếp vận Maersk Việt Nam" },
    { id: "C002", name: "Hãng tàu MSC (Mediterranean Shipping)" },
    { id: "C003", name: "Tổng công ty Tân Cảng Sài Gòn" },
];

export default function CreateJobModal({ drivers, vehicles, onClose, onSuccess, onSubmit, initialData }: {
    drivers: UserInterface.User[];
    vehicles: VehicleInterface.Vehicle[];
    onClose: () => void;
    onSuccess: () => void;
    onSubmit: (data: JobOrderInterface.CreateJobOrder) => Promise<any>;
    initialData?: JobOrderInterface.JobOrder | null;
}) {
    const isEdit = !!initialData;
    const isReadOnly = isEdit && initialData?.status !== "Pending";

    const [form, setForm] = useState<JobOrderInterface.CreateJobOrder>({
        isoCode: initialData?.container?.isoCode || "",
        jobType: initialData?.jobType || "GateIn",
        driverId: initialData?.driver?.userId || undefined,
        vehicleId: initialData?.vehicle?.vehicleId || undefined,
        sizeType: initialData?.container?.sizeType || "20G1",
        cargoWeight: initialData?.cargoWeight || 0,
        contractId: initialData?.contract?.contractId || "",
        yardId: initialData?.yardId || undefined,
        blockId: initialData?.block?.blockId || undefined
    });

    const [yards, setYards] = useState<YardInterface.Yard[]>([]);
    const [routing, setRouting] = useState({
        origin: initialData?.jobType === "GateIn" ? "Cổng chính (GATE-01)" : "Vị trí hiện tại",
        destination: ""
    });
    const [isCalculating, setIsCalculating] = useState(false);

    useEffect(() => {
        const fetchYards = async () => {
            try {
                const res = await YardApi.getYards({ status: "Active" });
                const fetchedYards = res.data?.data ?? [];
                setYards(fetchedYards);
                if (fetchedYards.length > 0 && !form.yardId) {
                    setForm(prev => ({ ...prev, yardId: fetchedYards[0].yardId }));
                }
            } catch { /* ignore */ }
        };
        fetchYards();
    }, []);

    useEffect(() => {
        const calculateRouting = async () => {
            // If we have initialData and it has occupiedPos fixed, use that for destination
            if (isEdit && initialData?.occupiedPos) {
                try {
                    const p = typeof initialData.occupiedPos === "string" ? JSON.parse(initialData.occupiedPos) : initialData.occupiedPos;
                    const posText = `Block ${initialData.block?.blockName} - Bay ${p.bay.toString().padStart(2, "0")} - Row ${p.row.toString().padStart(2, "0")} - Tier ${p.tier.toString().padStart(2, "0")}`;
                    setRouting(prev => ({ ...prev, destination: posText }));
                    if (isReadOnly) return; // Skip calculation if read only
                } catch (e) {
                    console.error("Error parsing occupiedPos", e);
                }
            }

            if (form.isoCode.length !== 11 || !form.yardId) {
                setRouting({ origin: "", destination: "" });
                return;
            }

            setIsCalculating(true);
            setRouting({ origin: "Đang xác định...", destination: "Đang xác định..." });

            try {
                const response = await axios.get(`${constants.url.api.core.local}/block/suggest-slot`, {
                    params: {
                        isoCode: form.isoCode,
                        jobType: form.jobType,
                        cargoWeight: form.cargoWeight,
                        yardId: form.yardId
                    },
                    withCredentials: true
                });

                const data = response.data;
                const slotText = `Block ${data.blockName} - Bay ${data.bay.toString().padStart(2, "0")} - Row ${data.row.toString().padStart(2, "0")} - Tier ${data.tier.toString().padStart(2, "0")}`;

                setForm(prev => ({
                    ...prev,
                    blockId: data.blockId,
                    occupiedPos: JSON.stringify({ bay: data.bay, row: data.row, tier: data.tier })
                }));


                if (form.jobType === "GateIn") {
                    setRouting({
                        origin: "Cổng chính (GATE-01)",
                        destination: slotText
                    });
                } else if (form.jobType === "GateOut") {
                    setRouting({
                        origin: slotText,
                        destination: "Cổng chính (GATE-01)"
                    });
                } else {
                    setRouting({
                        origin: "Vị trí hiện tại",
                        destination: slotText
                    });
                }
            } catch (err) {
                console.error("Lỗi khi gợi ý vị trí:", err);
                setRouting({
                    origin: "Không xác định",
                    destination: "Không tìm thấy vị trí phù hợp"
                });
                setForm(prev => ({ ...prev, blockId: undefined }));
            } finally {
                setIsCalculating(false);
            }
        };

        calculateRouting();
    }, [form.isoCode, form.jobType, form.cargoWeight, form.yardId]);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        let { name, value, type } = e.target;

        if (name === "isoCode") {
            value = value.replace(/\s/g, "").toUpperCase();

            // Auto size type based on ISO identification (usually the 5th character)
            let autoSize = form.sizeType;
            if (value.length >= 5) {
                const sizeChar = value.charAt(4); // MSKU'L' or MSKU'2'
                if (sizeChar === "2") autoSize = "20G1";
                else if (sizeChar === "4") autoSize = "40HC";
                else if (sizeChar === "L" || sizeChar === "9") autoSize = "45G1";
            } else if (value.length > 0) {
                // Fallback for codes without prefix or shorthand
                if (value.startsWith("2")) autoSize = "20G1";
                else if (value.startsWith("4")) autoSize = "40HC";
                else if (value.startsWith("L")) autoSize = "45G1";
            }

            setForm(prev => ({
                ...prev,
                isoCode: value,
                sizeType: autoSize
            }));
            return;
        }

        setForm((prev) => ({
            ...prev,
            [name]: type === "number" ? (parseFloat(value) || 0) :
                name === "vehicleId" || name === "yardId" ? (value ? Number(value) : undefined) :
                    value || undefined,
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const finalIsoCode = form.isoCode.trim().toUpperCase();
        if (finalIsoCode.length !== 11) { setError("Mã ISO phải đúng 11 ký tự"); return; }
        setSubmitting(true);
        setError(null);
        try {
            const submitData = {
                ...form,
                isoCode: finalIsoCode,
                contractId: form.contractId || undefined,
                driverId: form.driverId || undefined,
                vehicleId: form.vehicleId || undefined
            };

            const status = await onSubmit(submitData);

            if (status === 200 || status === 201) {
                onSuccess();
            } else {
                setError("Có lỗi xảy ra trong quá trình phát lệnh");
            }
        } catch {
            setError("Không thể kết nối đến máy chủ");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md px-4">
            <div className="w-full max-w-5xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden border border-gray-200 dark:border-gray-800 animate-in fade-in zoom-in duration-200">
                {/* Header */}
                <div className="flex items-center justify-between px-8 py-5 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-white/[0.02]">
                    <div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                            {isReadOnly ? "Chi tiết lệnh điều phối" : (isEdit ? "Chỉnh sửa lệnh điều phối" : "Phát lệnh điều phối vận hành")}
                        </h3>
                        <p className="text-sm text-gray-500 mt-1">
                            {isReadOnly ? `Thông tin chi tiết lệnh ${initialData?.jobId}` : (isEdit ? `Đang chỉnh sửa lệnh cho container ${initialData?.container?.isoCode}` : "Lập kế hoạch di chuyển container vào/ra hoặc nội bộ cảng")}
                        </p>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-400 transition-colors">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                        {/* Column 1: Container & Cargo */}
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
                                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Kích thước</label>
                                    <select
                                        name="sizeType"
                                        value={form.sizeType}
                                        disabled={form.jobType === "GateOut" || isReadOnly}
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

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Bãi gửi đến</label>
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
                                    {MOCK_CONTRACTS.map((c) => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Column 2: Transport Info */}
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

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Lái xe nhận lệnh</label>
                                <select
                                    name="driverId"
                                    value={form.driverId ?? ""}
                                    onChange={handleChange}
                                    disabled={isReadOnly}
                                    className="w-full h-11 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 text-sm text-gray-800 dark:text-white outline-none focus:border-brand-500 disabled:bg-gray-100"
                                >
                                    <option value="">— Chưa giao lái xe —</option>
                                    {drivers.map((d) => (
                                        <option key={d.userId} value={d.userId}>{d.fullName}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Số hiệu phương tiện</label>
                                <select
                                    name="vehicleId"
                                    value={form.vehicleId ?? ""}
                                    onChange={handleChange}
                                    disabled={isReadOnly}
                                    className="w-full h-11 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 text-sm text-gray-800 dark:text-white outline-none focus:border-brand-500 disabled:bg-gray-100 dark:disabled:bg-gray-800"
                                >
                                    <option value="">— Chưa gán xe —</option>
                                    {vehicles.map((v) => (
                                        <option key={v.vehicleId} value={v.vehicleId}>{v.licensePlate} ({v.vehicleType})</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Column 3: Routing */}
                        <div className="space-y-5 bg-gray-50/50 dark:bg-white/[0.02] p-6 rounded-2xl border border-gray-200 dark:border-gray-800">
                            <div className="flex items-center gap-2 mb-4">
                                <span className="flex items-center justify-center w-6 h-6 rounded bg-brand-500 text-white text-xs font-bold">3</span>
                                <h4 className="font-semibold text-gray-800 dark:text-white/90">Lộ trình đề xuất</h4>
                            </div>

                            <div className="space-y-6 relative py-2">
                                <div className="absolute left-4 top-6 bottom-6 w-0.5 bg-brand-500/20 border-l border-brand-500/40 border-dashed"></div>

                                <div className="relative flex items-start gap-4">
                                    <div className="mt-1 w-8 h-8 rounded-full bg-white dark:bg-gray-800 border-2 border-brand-500 flex items-center justify-center z-10">
                                        <div className="w-2 h-2 rounded-full bg-brand-500"></div>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Điểm đi (Origin)</p>
                                        <p className="text-sm font-semibold text-gray-800 dark:text-white">{routing.origin || "---"}</p>
                                    </div>
                                </div>

                                <div className="relative flex items-start gap-4">
                                    <div className="mt-1 w-8 h-8 rounded-full bg-white dark:bg-gray-800 border-2 border-brand-500 flex items-center justify-center z-10 shadow-lg shadow-brand-500/20">
                                        <svg className="w-4 h-4 text-brand-500" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Điểm đến (Destination)</p>
                                        <p className="text-sm font-bold text-brand-600 dark:text-brand-400">{routing.destination || "---"}</p>
                                        {isCalculating && <span className="text-[10px] text-brand-500 animate-pulse">Đang tối ưu vị trí...</span>}
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4 p-3 rounded-lg bg-brand-50/50 dark:bg-brand-500/5 border border-brand-100 dark:border-brand-500/10">
                                <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-relaxed italic">
                                    Mẹo: Hệ thống tự động ưu tiên các vị trí trống ở tầng thấp và gần cổng để tối ưu nhiên liệu.
                                </p>
                            </div>
                        </div>
                    </div>

                    {error && (
                        <div className="mt-8 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 px-4 py-3 text-sm text-red-600 dark:text-red-400 flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {error}
                        </div>
                    )}

                    <div className="flex items-center justify-between mt-10 pt-6 border-t border-gray-100 dark:border-gray-800">
                        <p className="text-xs text-gray-400 max-w-[200px]">
                            Lệnh này sẽ được thông báo ngay lập tức đến thiết bị cầm tay của lái xe sau khi phát.
                        </p>
                        <div className="flex gap-4">
                            <button type="button" onClick={onClose}
                                className="px-6 py-2.5 text-sm font-semibold text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
                                {isReadOnly ? "Đóng" : "Huỷ lệnh"}
                            </button>
                            {!isReadOnly && (
                                <>
                                    <button type="button"
                                        className="px-6 py-2.5 text-sm font-semibold text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                                        Lưu nháp
                                    </button>
                                    <button type="submit" disabled={submitting}
                                        className="px-8 py-2.5 text-sm font-bold text-white bg-brand-500 rounded-xl hover:bg-brand-600 active:scale-95 disabled:opacity-60 disabled:pointer-events-none transition-all shadow-lg shadow-brand-500/20">
                                        {submitting ? "Đang xử lý..." : (isEdit ? "Cập nhật lệnh" : "Lưu & Phát lệnh")}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}