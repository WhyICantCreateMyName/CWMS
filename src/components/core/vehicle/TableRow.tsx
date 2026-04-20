import Input from "@/components/form/input/InputField";
import TableActionButton from "@/components/ui/button/TableActionButton";
import { TableRow, TableCell } from "@/components/ui/table";
import { Toast } from "@/context/ToastContext";
import { useVehicle } from "@/hooks/useVehicle";
import { VehicleInterface } from "@/types";
import { useState } from "react";
import StatusChangeButton from "@/components/ui/button/StatusChangeButton";

type FormData = {
    licensePlate: string;
    vehicleType: string;
    isInternal: boolean;
    status: string;
}

export default function Row({
    item,
    NO,
    mutate,
    setIsCreating
}: {
    item?: VehicleInterface.Vehicle;
    NO?: number;
    mutate?: () => void;
    setIsCreating?: (value: boolean) => void;
}) {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<FormData>({
        licensePlate: item?.licensePlate || "",
        vehicleType: item?.vehicleType || "",
        isInternal: item?.isInternal || false,
        status: item?.status || "Active"
    });
    const [isEdited, setIsEdited] = useState(false);

    const { createVehicle, isCreatingVehicle, updateVehicle, isUpdatingVehicle, deleteVehicle, isDeletingVehicle } = useVehicle();

    const handleFormDataChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
        !isEdited && setIsEdited(true);
    }

    const handleCreateSubmit = async () => {
        const result = await createVehicle({ licensePlate: formData.licensePlate, vehicleType: formData.vehicleType, isInternal: formData.isInternal });
        setIsCreating?.(false);
        if (result === 200) {
            Toast.show({
                title: "Thành công",
                message: `Đã thêm mới phương tiện "${formData.licensePlate}"!`,
                variant: "success",
            });
            mutate?.();
        }
        else if (result === 409) {
            Toast.show({
                title: "Lỗi",
                message: `Phương tiện "${formData.licensePlate}" đã tồn tại!`,
                variant: "error",
            });
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi thêm mới phương tiện "${formData.licensePlate}"!`,
                variant: "error",
            });
        }
    }

    const handleUpdateSubmit = async () => {
        const result = item && await updateVehicle({ vehicleId: item.vehicleId, data: { ...formData } });
        if (result === 200) {
            setIsEditing(false);
            Toast.show({
                title: "Thành công",
                message: `Đã cập nhật phương tiện "${formData.licensePlate}"!`,
                variant: "success",
            });
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi cập nhật phương tiện "${formData.licensePlate}"!`,
                variant: "error",
            });
        }
    }

    const handleDeleteSubmit = async () => {
        const result = item && await deleteVehicle({ vehicleId: item.vehicleId });
        if (result === 200) {
            Toast.show({
                title: "Thành công",
                message: `Đã xóa phương tiện "${formData.licensePlate}"!`,
                variant: "success",
            });
            mutate?.();
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi xóa phương tiện "${formData.licensePlate}"!`,
                variant: "error",
            });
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
