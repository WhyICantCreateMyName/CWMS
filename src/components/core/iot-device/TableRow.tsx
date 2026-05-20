import Input from "@/components/form/input/InputField";
import TableActionButton from "@/components/ui/button/TableActionButton";
import { TableRow, TableCell } from "@/components/ui/table";
import { useIotDevice } from "@/hooks/useIotDevice";
import { IotDeviceInterface } from "@/types";
import { useState, useRef } from "react";
import { Power, PowerOff, Printer, BellRing, Upload } from "lucide-react";
import Badge from "@/components/ui/badge/Badge";
import Select from "@/components/form/Select";
import Barcode from "react-barcode";

type FormData = {
    macAddress: string;
    deviceName: string;
    status: "AVAILABLE" | "IN_USE" | "MAINTENANCE" | "LOST";
    containerIsoCode: string;
}

const statusOptions = [
    { value: "AVAILABLE", label: "Sẵn sàng" },
    { value: "IN_USE", label: "Đang dùng" },
    { value: "MAINTENANCE", label: "Bảo trì" },
    { value: "LOST", label: "Thất lạc" },
];

export default function Row({
    item,
    NO,
    mutate,
    setIsCreating,
    isSelected,
    onToggle
}: {
    item?: IotDeviceInterface.IotDevice;
    NO?: number;
    mutate?: () => void;
    setIsCreating?: (value: boolean) => void;
    isSelected?: boolean;
    onToggle?: (val: boolean) => void;
}) {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<FormData>({
        macAddress: item?.macAddress || "",
        deviceName: item?.deviceName || "",
        status: item?.status || "AVAILABLE",
        containerIsoCode: item?.containerIsoCode || ""
    });
    const [isEdited, setIsEdited] = useState(false);

    const { createIotDevice, updateIotDevice, deleteIotDevice, wakeDevice, sleepDevice, identifyDevice, updateFirmware } = useIotDevice();

    const handleFormDataChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
        !isEdited && setIsEdited(true);
    }

    const handleStatusChange = (value: string) => {
        setFormData({ ...formData, status: value as any });
        !isEdited && setIsEdited(true);
    }

    const handleCreateSubmit = async () => {
        const result = await createIotDevice({ macAddress: formData.macAddress, deviceName: formData.deviceName });
        
        if (result === 201 || result === 200) {
            setIsCreating?.(false);
            mutate?.();
        }
    }

    const handleUpdateSubmit = async () => {
        const result = item && await updateIotDevice({
            macAddress: item.macAddress,
            data: {
                deviceName: formData.deviceName,
                status: formData.status,
                containerIsoCode: formData.containerIsoCode
            }
        });
        if (result === 200) {
            setIsEditing(false);
            mutate?.();
        }
    }

    const handleDeleteSubmit = async () => {
        const result = item && await deleteIotDevice({ macAddress: item.macAddress });
        if (result === 200 || result === 204) {
            mutate?.();
        }
    }

    const handleWake = async () => {
        if (!item) return;
        await wakeDevice(item.macAddress);
    }

    const handleSleep = async () => {
        if (!item) return;
        await sleepDevice(item.macAddress);
    }

    const handleIdentify = async () => {
        if (!item) return;
        await identifyDevice(item.macAddress);
    }

    const renderStatusBadge = (status: string) => {
        switch (status) {
            case "AVAILABLE":
                return <Badge color="success">Sẵn sàng</Badge>;
            case "IN_USE":
                return <Badge color="info">Đang dùng</Badge>;
            case "MAINTENANCE":
                return <Badge color="warning">Bảo trì</Badge>;
            case "LOST":
                return <Badge color="error">Thất lạc</Badge>;
            default:
                return <Badge color="light">{status}</Badge>;
        }
    }

    return (
        <TableRow className={isSelected ? "bg-brand-50/50 dark:bg-brand-500/5" : ""}>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                {item && (
                    <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                        checked={isSelected}
                        onChange={(e) => onToggle?.(e.target.checked)}
                    />
                )}
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <div className="flex items-center justify-center gap-2">
                    <TableActionButton
                        isCreating={!item}
                        setIsCreating={setIsCreating}
                        onCreateClick={handleCreateSubmit}
                        onEditClick={() => setIsEditing(true)}
                        onDeleteClick={handleDeleteSubmit}
                        isEditing={isEditing}
                        setIsEditing={setIsEditing}
                        onApplyEditClick={handleUpdateSubmit}
                    />
                    {item && (
                        <div className="flex gap-1 border-l pl-2 border-gray-200 dark:border-gray-700">
                            <button onClick={handleIdentify} title="Nhận diện thiết bị (Nháy đèn/Kêu)" className="p-1 text-yellow-500 hover:bg-yellow-50 rounded">
                                <BellRing size={16} />
                            </button>
                            <button onClick={handleWake} title="Wake device" className="p-1 text-green-500 hover:bg-green-50 rounded">
                                <Power size={16} />
                            </button>
                            <button onClick={handleSleep} title="Sleep device" className="p-1 text-red-500 hover:bg-red-50 rounded">
                                <PowerOff size={16} />
                            </button>
                        </div>
                    )}
                </div>
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                {NO === 0 ? "---" : NO}
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    name="macAddress"
                    value={formData.macAddress}
                    onChange={handleFormDataChange}
                    disabled={!!item}
                    placeholder="MAC Address..."
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    name="deviceName"
                    value={formData.deviceName}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="Tên thiết bị..."
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    name="containerIsoCode"
                    value={formData.containerIsoCode}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="ISO Code..."
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                {item?.lastSeen ? new Date(item.lastSeen).toLocaleString('vi-VN') : "---"}
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                {isEditing || !item ? (
                    <Select
                        options={statusOptions}
                        defaultValue={formData.status}
                        onChange={handleStatusChange}
                        className="h-9 text-xs"
                    />
                ) : (
                    renderStatusBadge(item.status)
                )}
            </TableCell>
        </TableRow>
    )
}
