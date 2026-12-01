import React, { useState, useEffect } from "react";
import { ContractInterface, JobOrderInterface, UserInterface, VehicleInterface, YardInterface, CargoTypeInterface } from "@/types";
import { useJobOrder } from "@/hooks/useJobOrders";
import { useBlocks } from "@/hooks/useBlock";
import { useUsers } from "@/hooks/useUser";
import { InventoryLedgerApi } from "@/services";
import CargoInfoSection from "./CargoInfoSection";
import RoutingSection from "./RoutingSection";
import RepositionMapSection from "./RepositionMapSection";
import TransportInfoSection from "./TransportInfoSection";
import dynamic from "next/dynamic";
import { isValidContainerISO6346, calculateISO6346CheckDigit } from "@/utils";
import { Toast } from "@/context/ToastContext";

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
        driverId: initialData?.driver?.driverId || undefined,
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
        initialData ? (initialData.driver?.driverId ? "internal" : "external") : "internal"
    );

    const handleTransportTypeChange = (type: "internal" | "external") => {
        setTransportType(type);
        if (type === "external") {
            setForm(prev => ({ ...prev, driverId: undefined, vehicleId: undefined }));
        }
    };

    const { createJobOrder, updateJobOrder, isCreatingJobOrder, isUpdatingJobOrder } = useJobOrder();

    const { data: blocks } = useBlocks(form.yardId || 0);

    const [driverKeyword, setDriverKeyword] = useState("");
    const { data: fetchedDriversData } = useUsers({
        status: "Active",
        roleId: 4,
        keyword: driverKeyword || undefined,
        limit: 100
    });
    const baseDrivers = driverKeyword ? (fetchedDriversData?.data || []) : (drivers || []);
    const displayDrivers = [...baseDrivers];
    if (form.driverId) {
        const selectedDriver = drivers.find(d => d.driver?.driverId === form.driverId)
            || fetchedDriversData?.data?.find(d => d.driver?.driverId === form.driverId);
        if (selectedDriver && !displayDrivers.some(d => (d.driver?.driverId || d.userId) === (selectedDriver.driver?.driverId || selectedDriver.userId))) {
            displayDrivers.push(selectedDriver);
        }
    }

    useEffect(() => {
        if (form.driverId) {
            const selectedDriver = displayDrivers.find(d => d.driver?.driverId === form.driverId);
            if (selectedDriver && selectedDriver.vehicle) {
                setForm(prev => ({ ...prev, vehicleId: selectedDriver.vehicle?.vehicleId }));
            } else {
                setForm(prev => ({ ...prev, vehicleId: undefined }));
            }
        } else {
            setForm(prev => ({ ...prev, vehicleId: undefined }));
        }
    }, [form.driverId, displayDrivers]);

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
            console.log("checkContainerLocation triggered. isoCode:", form.isoCode, "jobType:", form.jobType);
            if (form.isoCode.length === 11 && (form.jobType === "GATEOUT" || form.jobType === "REPOSITION")) {
                try {
                    console.log("Fetching ledger for:", form.isoCode);
                    const res = await InventoryLedgerApi.getInventoryLedgers({
                        isoCode: form.isoCode,
                        status: "IN_YARD",
                        limit: 1
                    });
                    console.log("API response getInventoryLedgers:", res.data);
                    if (res.data?.data?.[0]) {
                        const ledger = res.data.data[0];
                        const activeYard = yards.find(y => y.yardId === ledger.yardId);
                        console.log("Found ledger:", ledger, "activeYard:", activeYard);
                        if (activeYard) {
                            const lat = activeYard.latitude ? Number(activeYard.latitude) : undefined;
                            const lng = activeYard.longitude ? Number(activeYard.longitude) : undefined;
                            const yardNameStr = activeYard.yardName + (activeYard.address ? " - " + activeYard.address : "");
                            const blockNameStr = ledger.blockName || `Block ${ledger.blockId}`;
                            const locName = `${yardNameStr} (Khu ${blockNameStr})`;

                            console.log("Fetched active container ledger:", ledger);
                            setForm(prev => ({
                                ...prev,
                                yardId: ledger.yardId,
                                blockId: prev.blockId || (form.jobType === "GATEOUT" ? ledger.blockId : undefined),
                                contractId: form.jobType === "GATEOUT" ? (ledger.contractId || "") : prev.contractId,
                                startLat: lat,
                                startLng: lng,
                                startName: locName
                            }));
                        }
                    } else {
                        console.log("No active ledger found in yard for container:", form.isoCode);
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
            const normalized = value.replace(/\s/g, "").toUpperCase();
            const prevVal = form.isoCode || "";
            let finalVal = normalized;
            if (normalized.length === 10 && prevVal.length === 9) {
                const checkDigit = calculateISO6346CheckDigit(normalized);
                if (checkDigit !== null) {
                    finalVal = normalized + checkDigit;
                }
            }

            setForm(prev => ({
                ...prev,
                isoCode: finalVal,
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

        if (!isValidContainerISO6346(finalIsoCode)) {
            Toast.show({
                title: "Lỗi định dạng container",
                message: "Mã container không hợp lệ theo chuẩn ISO 6346 (Yêu cầu đúng 4 chữ cái + 7 chữ số, ví dụ: MSKU6035212).",
                variant: "error"
            });
            return;
        }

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
                    {form.jobType === "REPOSITION" ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                            {/* Column 1: Cargo Info (Section 1) then Transport Info (Section 2) */}
                            <div className="space-y-10">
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
                                <TransportInfoSection
                                    form={form}
                                    handleChange={handleChange}
                                    isReadOnly={isReadOnly}
                                    drivers={displayDrivers}
                                    transportType={transportType}
                                    handleTransportTypeChange={handleTransportTypeChange}
                                    onSearchChange={setDriverKeyword}
                                />
                            </div>

                            {/* Columns 2 & 3: Section 3: Reposition Block/Slot Selector */}
                            <div className="md:col-span-2">
                                <RepositionMapSection
                                    form={form}
                                    setForm={setForm}
                                    isReadOnly={isReadOnly}
                                    blocks={blocks}
                                />
                            </div>
                        </div>
                    ) : (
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
                            <TransportInfoSection
                                form={form}
                                handleChange={handleChange}
                                isReadOnly={isReadOnly}
                                drivers={displayDrivers}
                                transportType={transportType}
                                handleTransportTypeChange={handleTransportTypeChange}
                                onSearchChange={setDriverKeyword}
                            />

                            {/* Section 3: Routing & Journey */}
                            <RoutingSection
                                form={form}
                                setForm={setForm}
                                isReadOnly={isReadOnly}
                                yards={yards}
                            />
                        </div>
                    )}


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