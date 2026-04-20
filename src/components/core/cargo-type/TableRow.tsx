import TableActionButton from "@/components/ui/button/TableActionButton";
import { TableRow, TableCell } from "@/components/ui/table";
import { Toast } from "@/context/ToastContext";
import { useCargoType } from "@/hooks/useCargoType";
import { CargoTypeInterface } from "@/types";
import { useState } from "react";
import StatusChangeButton from "@/components/ui/button/StatusChangeButton";
import Input from "@/components/form/input/InputField";

type FormData = {
    typeName: string;
    status: string;
}

export default function Row({
    item,
    NO,
    mutate,
    setIsCreating
}: {
    item?: CargoTypeInterface.CargoType;
    NO?: number;
    mutate?: () => void;
    setIsCreating?: (value: boolean) => void;
}) {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<FormData>({ typeName: item?.typeName || "", status: item?.status || "Active" });
    const [isEdited, setIsEdited] = useState(false);

    const { createCargoType, isCreatingCargoType, createError, updateCargoType, isUpdatingCargoType, updateError, deleteCargoType, isDeletingCargoType, deleteError } = useCargoType();

    const handleFormDataChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        !isEdited && setIsEdited(true);
    }

    const handleCreateSubmit = async () => {
        const result = await createCargoType({ typeName: formData.typeName });
        setIsCreating?.(false);
        if (result === 200) {
            Toast.show({
                title: "Thành công",
                message: `Đã thêm mới loại hàng hóa "${formData.typeName}"!`,
                variant: "success",
            });
        }
        else if (result === 409) {
            Toast.show({
                title: "Lỗi",
                message: `Loại hàng hóa "${formData.typeName}" đã tồn tại!`,
                variant: "error",
            });
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi thêm mới loại hàng hóa "${formData.typeName}"!`,
                variant: "error",
            });
        }
    }

    const handleUpdateSubmit = async () => {
        const result = item && await updateCargoType({ typeId: item.typeId, typeName: formData.typeName, status: formData.status });
        if (result === 200) {
            setIsEditing(false);
            Toast.show({
                title: "Thành công",
                message: `Đã cập nhật loại hàng hóa "${formData.typeName}"!`,
                variant: "success",
            });
        }
        else if (result === 409) {
            Toast.show({
                title: "Lỗi",
                message: `Loại hàng hóa "${formData.typeName}" đã tồn tại!`,
                variant: "error",
            });
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi cập nhật loại hàng hóa "${formData.typeName}"!`,
                variant: "error",
            });
        }
    }

    const handleDeleteSubmit = async () => {
        const result = item && await deleteCargoType({ typeId: item.typeId });
        if (result === 200) {
            Toast.show({
                title: "Thành công",
                message: `Đã xóa loại hàng hóa "${formData.typeName}"!`,
                variant: "success",
            });
            mutate?.();
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi xóa loại hàng hóa "${formData.typeName}"!`,
                variant: "error",
            });
        }
    }



    return (
        <TableRow>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <TableActionButton
                    isCreating={item ? false : true}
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
                    name="typeName"
                    value={formData.typeName}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="Tên loại hàng..."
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