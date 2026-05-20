import React, { useState, useEffect } from "react";
import { ContractInterface, JobOrderInterface, UserInterface, VehicleInterface, YardInterface, CargoTypeInterface } from "@/types";
import { useJobOrder } from "@/hooks/useJobOrders";
import { useBlocks } from "@/hooks/useBlock";
import { InventoryLedgerApi } from "@/services";
import CargoInfoSection from "./CargoInfoSection";
import RoutingSection from "./RoutingSection";
import dynamic from "next/dynamic";

const JOB_TYPE_OPTIONS = [
    { value: "GATEIN", label: "Nhập bãi" },
    { value: "GATEOUT", label: "Xuất bãi" },
    { value: "REPOSITION", label: "Di chuyển" },
];

export default function CreateJobModal({
    drivers,
    vehicles,
    yards,
    cargoTypes,
    contracts,
    onClose,
    onSuccess,
    initialData,
    prefillIsoCode,
    prefillJobType,
}: {
    drivers: UserInterface.User[];
    vehicles: VehicleInterface.Vehicle[];
    yards: YardInterface.Yard[];
    cargoTypes: CargoTypeInterface.CargoType[];
    contracts: ContractInterface.Contract[];
    onClose: () => void;
    onSuccess: () => void;
    initialData?: JobOrderInterface.JobOrder | null;
    prefillIsoCode?: string;
    prefillJobType?: string;
}) {
    const isEdit = !!initialData;
    const isReadOnly = isEdit && initialData?.status === "COMPLETED";

    const [form, setForm] = useState<JobOrderInterface.CreateJobOrder>({
        isoCode: initialData?.container?.isoCode || prefillIsoCode || "",
        jobType: initialData?.jobType || prefillJobType || "GATEIN",
        driverId: initialData?.driver?.userId || undefined,
        vehicleId: initialData?.vehicle?.vehicleId || undefined,
        sizeType: initialData?.container?.sizeType || "20G1",
        cargoWeight: initialData?.cargoWeight || 0,
        contractId: initialData?.contract?.contractId || "",
        yardId: initialData?.yardId || undefined,
        blockId: initialData?.block?.blockId || undefined,
        isReefer: initialData?.isReefer || false,
        typeId: initialData?.typeId || undefined,
        startLat: initialData?.startLat || undefined,
        startLng: initialData?.startLng || undefined,
        startName: initialData?.startName || "",
        endLat: initialData?.endLat || undefined,
        endLng: initialData?.endLng || undefined,
        endName: initialData?.endName || "",
        routeGeometry: initialData?.routeGeometry || "",
    });

    const [transportType, setTransportType] = useState<"internal" | "external">(
        initialData ? (initialData.driver?.userId ? "internal" : "external") : "internal"
    );

    const handleTransportTypeChange = (type: "internal" | "external") => {
        setTransportType(type);
        if (type === "external") {
            setForm(prev => ({ ...prev, driverId: undefined, vehicleId: undefined }));
        }
    };

    const { createJobOrder, updateJobOrder, isCreatingJobOrder, isUpdatingJobOrder } = useJobOrder();

    const { data: blocks } = useBlocks(form.yardId || 0);



    useEffect(() => {
        if (form.jobType === "GATEIN" && yards.length > 0) {
            const currentYardId = form.yardId || yards[0].yardId;
            const selectedYard = yards.find(y => y.yardId === currentYardId);


            const endLat = selectedYard?.latitude ? Number(selectedYard.latitude) : undefined;
            const endLng = selectedYard?.longitude ? Number(selectedYard.longitude) : undefined;
            const endName = selectedYard ? selectedYard.yardName + (selectedYard.address ? " - " + selectedYard.address : "") : "";

            setForm(prev => ({
                ...prev,
                yardId: currentYardId,
                startLat: prev.startLat,
                startLng: prev.startLng,
                startName: prev.startName,
                endLat: prev.endLat || endLat,
                endLng: prev.endLng || endLng,
                endName: prev.endName || endName
            }));
        }
    }, [yards, form.yardId, form.jobType]);

    useEffect(() => {
        if (form.jobType === "GATEOUT") {
            setForm(prev => ({
                ...prev,
                endLat: prev.endLat,
                endLng: prev.endLng,
                endName: prev.endName
            }));
        }
    }, [form.jobType]);

    // Fetch container's active location in yard for GATEOUT and REPOSITION jobs
    useEffect(() => {
        const checkContainerLocation = async () => {
            if (form.isoCode.length === 11 && (form.jobType === "GATEOUT" || form.jobType === "REPOSITION")) {
                try {
                    const res = await InventoryLedgerApi.getInventoryLedgers({
                        isoCode: form.isoCode,
                        status: "IN_YARD",
                        limit: 1
                    });
                    if (res.data?.data?.[0]) {
                        const ledger = res.data.data[0];
                        const activeYard = yards.find(y => y.yardId === ledger.yardId);
                        if (activeYard) {
                            const lat = activeYard.latitude ? Number(activeYard.latitude) : undefined;
                            const lng = activeYard.longitude ? Number(activeYard.longitude) : undefined;
                            const yardNameStr = activeYard.yardName + (activeYard.address ? " - " + activeYard.address : "");
                            const blockNameStr = ledger.blockName || `Block ${ledger.blockId}`;
                            const locName = `${yardNameStr} (Khu ${blockNameStr})`;

                            setForm(prev => ({
                                ...prev,
                                yardId: ledger.yardId,
                                blockId: prev.blockId || (form.jobType === "GATEOUT" ? ledger.blockId : undefined),
                                startLat: lat,
                                startLng: lng,
                                startName: locName
                            }));
                        }
                    }
                } catch (error) {
                    console.error("Failed to check container location:", error);
                }
            } else if (form.isoCode.length < 11 && (form.jobType === "GATEOUT" || form.jobType === "REPOSITION")) {
                setForm(prev => ({
                    ...prev,
                    yardId: undefined,
                    blockId: undefined,
                    startLat: undefined,
                    startLng: undefined,
                    startName: ""
                }));
            }
        };

        checkContainerLocation();
    }, [form.isoCode, form.jobType, yards]);



    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        let { name, value, type } = e.target;

        if (name === "isoCode") {
            value = value.replace(/\s/g, "").toUpperCase();

            setForm(prev => ({
                ...prev,
                isoCode: value,
            }));
            return;
        }

        if (name === "yardId") {
            const yardIdNum = value ? Number(value) : undefined;
            const selectedYard = yards.find(y => y.yardId === yardIdNum);
            if (selectedYard) {
                const lat = selectedYard.latitude ? Number(selectedYard.latitude) : undefined;
                const lng = selectedYard.longitude ? Number(selectedYard.longitude) : undefined;
                const nameStr = selectedYard.yardName + (selectedYard.address ? " - " + selectedYard.address : "");

                if (form.jobType === "GATEIN") {
                    setForm(prev => ({
                        ...prev,
                        yardId: yardIdNum,
                        endLat: lat,
                        endLng: lng,
                        endName: nameStr
                    }));
                } else {
                    setForm(prev => ({
                        ...prev,
                        yardId: yardIdNum
                    }));
                }
            } else {
                if (form.jobType === "GATEIN") {
                    setForm(prev => ({
                        ...prev,
                        yardId: undefined,
                        endLat: undefined,
                        endLng: undefined,
                        endName: ""
                    }));
                } else {
                    setForm(prev => ({
                        ...prev,
                        yardId: undefined
                    }));
                }
            }
            return;
        }

        if (name === "blockId") {
            const blockIdNum = value ? Number(value) : undefined;
            const chosenBlock = blocks?.find(b => b.blockId === blockIdNum);
            const activeYard = yards.find(y => y.yardId === form.yardId);

            if (chosenBlock && activeYard) {
                const lat = activeYard.latitude ? Number(activeYard.latitude) : undefined;
                const lng = activeYard.longitude ? Number(activeYard.longitude) : undefined;
                const yardNameStr = activeYard.yardName + (activeYard.address ? " - " + activeYard.address : "");
                const destName = `${yardNameStr} (Khu ${chosenBlock.blockName})`;

                setForm(prev => ({
                    ...prev,
                    blockId: blockIdNum,
                    endLat: lat,
                    endLng: lng,
                    endName: destName
                }));
            } else {
                setForm(prev => ({
                    ...prev,
                    blockId: undefined,
                    endLat: undefined,
                    endLng: undefined,
                    endName: ""
                }));
            }
            return;
        }

        if (name === "jobType") {
            setForm(prev => ({
                ...prev,
                jobType: value,
                yardId: value === "GATEIN" ? prev.yardId : undefined,
                blockId: undefined,
                startLat: undefined,
                startLng: undefined,
                startName: "",
                endLat: undefined,
                endLng: undefined,
                endName: "",
                routeGeometry: ""
            }));
            return;
        }

        setForm((prev) => ({
            ...prev,
            [name]: type === "number" ? (value === "" ? undefined : parseFloat(value)) :
                name === "vehicleId" || name === "yardId" ? (value ? Number(value) : undefined) :
                    value || undefined,
        }));
    };



    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const finalIsoCode = form.isoCode.trim().toUpperCase();
        if (finalIsoCode.length !== 11) return;

        try {
            const submitData = {
                ...form,
                isoCode: finalIsoCode,
                contractId: form.contractId || undefined,
                driverId: form.driverId === null ? null : (form.driverId || undefined),
                vehicleId: form.vehicleId === null ? null : (form.vehicleId || undefined)
            };

            const status = isEdit
                ? await updateJobOrder({ jobId: initialData.jobId, data: submitData })
                : await createJobOrder(submitData);

            if (status === 200 || status === 201) {
                onSuccess();
            }
        } catch (err) {
            console.error("Submission failed:", err);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md px-4">
            <div className="w-full w-[75vw] max-w-[1200px] bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden border border-gray-200 dark:border-gray-800 animate-in fade-in zoom-in duration-200">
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
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                        {/* Column 1: Container & Cargo */}
                        <CargoInfoSection
                            form={form}
                            isEdit={isEdit}
                            isReadOnly={isReadOnly}
                            cargoTypes={cargoTypes}
                            yards={yards}
                            contracts={contracts}
                            blocks={blocks}
                            handleChange={handleChange}
                        />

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
                                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">Hình thức vận tải</label>
                                <div className="flex bg-gray-100/80 dark:bg-gray-800 rounded-lg p-1">
                                    <button
                                        type="button"
                                        disabled={isReadOnly}
                                        onClick={() => handleTransportTypeChange?.("internal")}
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
                                        onClick={() => handleTransportTypeChange?.("external")}
                                        className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-semibold rounded-md transition-all ${transportType === "external" ? "bg-white dark:bg-gray-700 shadow text-blue-600 dark:text-blue-400" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}
                                    >
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                        </svg>
                                        Xe Ngoài
                                    </button>
                                </div>
                            </div>

                            {transportType === "external" ? (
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
                                </>
                            )}
                        </div>

                        {/* Section 3: Routing & Journey */}
                        <RoutingSection
                            form={form}
                            setForm={setForm}
                            isReadOnly={isReadOnly}
                            yards={yards}
                        />
                    </div>


                    <div className="flex items-center justify-between mt-10 pt-6 border-t border-gray-100 dark:border-gray-800">
                        <p className="text-xs text-gray-400 max-w-[200px]">
                            Lệnh này sẽ được thông báo ngay lập tức đến thiết bị di động của lái xe sau khi phát.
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
                                    <button type="submit" disabled={isCreatingJobOrder || isUpdatingJobOrder}
                                        className="px-8 py-2.5 text-sm font-bold text-white bg-brand-500 rounded-xl hover:bg-brand-600 active:scale-95 disabled:opacity-60 disabled:pointer-events-none transition-all shadow-lg shadow-brand-500/20">
                                        {(isCreatingJobOrder || isUpdatingJobOrder) ? "Đang xử lý..." : (isEdit ? "Cập nhật lệnh" : "Lưu & Phát lệnh")}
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