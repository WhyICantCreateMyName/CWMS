import Input from "@/components/form/input/InputField";
import TableActionButton from "@/components/ui/button/TableActionButton";
import { TableRow, TableCell } from "@/components/ui/table";
import { useVehicle } from "@/hooks/useVehicle";
import { VehicleInterface, UserInterface } from "@/types";
import { useState } from "react";
import StatusChangeButton from "@/components/ui/button/StatusChangeButton";
import { SearchDropdown } from "@/components/ui/dropdown/SearchDropdown";
import { Toast } from "@/context/ToastContext";

type FormData = {
    licensePlate: string;
    vehicleType: string;
    isInternal: boolean;
    status: string;
    driverId: string;
}

export default function Row({
    item,
    NO,
    mutate,
    setIsCreating,
    drivers,
    mutateDrivers
}: {
    item?: VehicleInterface.Vehicle;
    NO?: number;
    mutate?: () => void;
    setIsCreating?: (value: boolean) => void;
    drivers?: UserInterface.User[];
    mutateDrivers?: () => void;
}) {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<FormData>({
        licensePlate: item?.licensePlate || "",
        vehicleType: item?.vehicleType || "",
        isInternal: item?.isInternal || false,
        status: item?.status || "Active",
        driverId: item?.driver?.userId || item?.driverId || ""
    });
    const [isEdited, setIsEdited] = useState(false);

    const { createVehicle, isCreatingVehicle, updateVehicle, isUpdatingVehicle, deleteVehicle, isDeletingVehicle } = useVehicle();

    const handleFormDataChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        const checked = (e.target as HTMLInputElement).checked;
        const type = e.target.type;
        setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
        !isEdited && setIsEdited(true);
    }

    const executeCreate = async () => {
        const result = await createVehicle({
            licensePlate: formData.licensePlate,
            vehicleType: formData.vehicleType,
            isInternal: formData.isInternal,
            driverId: formData.driverId || undefined
        });

        if (result === 200) {
            setIsCreating?.(false);
            mutate?.();
            mutateDrivers?.();
        }
    };

    const executeUpdate = async () => {
        const result = item && await updateVehicle({
            vehicleId: item.vehicleId,
            data: {
                ...formData,
                driverId: formData.driverId || undefined
            }
        });
        if (result === 200) {
            setIsEditing(false);
            mutate?.();
            mutateDrivers?.();
        }
    };

    const handleCreateSubmit = async () => {
        if (formData.driverId) {
            const selectedDriver = drivers?.find((d) => d.userId === formData.driverId);
            if (
                selectedDriver &&
                selectedDriver.vehicle &&
                selectedDriver.vehicle.vehicleId !== item?.vehicleId
            ) {
                Toast.show({
                    title: "Xác nhận ghi đè tài xế",
                    message: `Tài xế ${selectedDriver.fullName} hiện đang sở hữu xe ${selectedDriver.vehicle.licensePlate}. Bạn có chắc chắn muốn ghi đè để chuyển sang xe hiện tại?`,
                    variant: "warning",
                    disableClickToClose: true,
                    duration: 15000,
                    actionText: "Ghi đè",
                    onActionClick: executeCreate
                });
                return;
            }
        }
        await executeCreate();
    }

    const handleUpdateSubmit = async () => {
        if (formData.driverId) {
            const selectedDriver = drivers?.find((d) => d.userId === formData.driverId);
            if (
                selectedDriver &&
                selectedDriver.vehicle &&
                selectedDriver.vehicle.vehicleId !== item?.vehicleId
            ) {
                Toast.show({
                    title: "Xác nhận ghi đè tài xế",
                    message: `Tài xế ${selectedDriver.fullName} hiện đang sở hữu xe ${selectedDriver.vehicle.licensePlate}. Bạn có chắc chắn muốn ghi đè để chuyển sang xe hiện tại?`,
                    variant: "warning",
                    disableClickToClose: true,
                    duration: 15000,
                    actionText: "Ghi đè",
                    onActionClick: executeUpdate
                });
                return;
            }
        }
        await executeUpdate();
    }

    const handleDeleteSubmit = async () => {
        const result = item && await deleteVehicle({ vehicleId: item.vehicleId });
        if (result === 200) {
            mutate?.();
            mutateDrivers?.();
        }
    }

    return (
        <TableRow>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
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
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                {NO}
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    name="licensePlate"
                    value={formData.licensePlate}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="59A-123.45..."
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    name="vehicleType"
                    value={formData.vehicleType}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="Xe đầu kéo..."
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                {(!isEditing && !!item) ? (
                    <span className="text-gray-800 dark:text-gray-200">
                        {item?.driver?.fullName || "Chưa giao"}
                    </span>
                ) : (
                    <SearchDropdown
                        items={drivers || []}
                        value={formData.driverId}
                        onChange={(val) => {
                            setFormData({ ...formData, driverId: val });
                            !isEdited && setIsEdited(true);
                        }}
                        placeholder="-- Chưa giao --"
                        searchPlaceholder="Tìm tên, SĐT, email..."
                        getOptionLabel={(d) => `${d.fullName} ${d.phone ? `(${d.phone})` : ""}`}
                        getOptionValue={(d) => d.userId}
                        getFilteredItems={(allDrivers, q) => {
                            const search = q.trim().toLowerCase();
                            if (!search) {
                                // Default: only show drivers without vehicle OR the driver already assigned to this vehicle
                                return allDrivers.filter(
                                    (d) => !d.vehicle || d.userId === item?.driver?.userId || d.userId === item?.driverId
                                );
                            }
                            // Searching: bypass vehicle constraint and match text
                            return allDrivers.filter(
                                (d) =>
                                    d.fullName.toLowerCase().includes(search) ||
                                    d.phone?.toLowerCase().includes(search) ||
                                    d.email.toLowerCase().includes(search)
                            );
                        }}
                        disabled={!isEditing && !!item}
                    />
                )}
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <input
                    type="checkbox"
                    name="isInternal"
                    checked={formData.isInternal}
                    onChange={handleFormDataChange}
                    className={
                        "h-5 w-5 " +
                        ((isEditing || !item) ? "cursor-pointer" : "cursor-not-allowed")
                    }
                    disabled={!isEditing && !!item}
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <StatusChangeButton
                    value={formData.status}
                    onChange={(newStatus) => setFormData({ ...formData, status: newStatus })}
                    disabled={!isEditing && !!item}
                />
            </TableCell>
        </TableRow>
    )
}
