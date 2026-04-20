import Input from "@/components/form/input/InputField";
import Select from "@/components/form/Select";
import TableActionButton from "@/components/ui/button/TableActionButton";
import { TableRow, TableCell } from "@/components/ui/table";
import { Toast } from "@/context/ToastContext";
import { useContainer } from "@/hooks/useContainer";
import { ContainerInterface } from "@/types";
import { useState } from "react";
import StatusChangeButton from "@/components/ui/button/StatusChangeButton";

type FormData = {
    isoCode: string;
    sizeType: string;
    tareWeight: number;
    maxPayload: number;
    state: string;
    status: string;
}

export default function Row({
    item,
    NO,
    mutate,
    setIsCreating
}: {
    item?: ContainerInterface.Container;
    NO?: number;
    mutate?: () => void;
    setIsCreating?: (value: boolean) => void;
}) {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<FormData>({
        isoCode: item?.isoCode || "",
        sizeType: item?.sizeType || "20ft",
        tareWeight: item?.tareWeight || 0,
        maxPayload: item?.maxPayload || 0,
        state: item?.state || "",
        status: item?.status || "Active"
    });
    const [isEdited, setIsEdited] = useState(false);

    const { createContainer, isCreatingContainer, createError, updateContainer, isUpdatingContainer, updateError, deleteContainer, isDeletingContainer, deleteError } = useContainer();

    const handleFormDataChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
        !isEdited && setIsEdited(true);
    }

    const handleSelectChange = (name: string, value: string) => {
        setFormData({ ...formData, [name]: value });
        !isEdited && setIsEdited(true);
    }

    const handleCreateSubmit = async () => {
        const result = await createContainer({ isoCode: formData.isoCode, sizeType: formData.sizeType, weight: formData.tareWeight, maxPayload: formData.maxPayload, state: formData.state });
        setIsCreating?.(false);
        if (result === 200) {
            Toast.show({
                title: "Thành công",
                message: `Đã thêm mới container "${formData.isoCode}"!`,
                variant: "success",
            });
            mutate?.();
        }
        else if (result === 409) {
            Toast.show({
                title: "Lỗi",
                message: `Container "${formData.isoCode}" đã tồn tại!`,
                variant: "error",
            });
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi thêm mới container "${formData.isoCode}"!`,
                variant: "error",
            });
        }
    }

    const handleUpdateSubmit = async () => {
        const result = item && await updateContainer({ isoCode: item.isoCode, data: { sizeType: formData.sizeType, weight: formData.tareWeight, maxPayload: formData.maxPayload, state: formData.state, status: formData.status } });
        if (result === 200) {
            setIsEditing(false);
            Toast.show({
                title: "Thành công",
                message: `Đã cập nhật container "${formData.isoCode}"!`,
                variant: "success",
            });
        }
        else if (result === 409) {
            Toast.show({
                title: "Lỗi",
                message: `Container "${formData.isoCode}" đã tồn tại!`,
                variant: "error",
            });
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi cập nhật container "${formData.isoCode}"!`,
                variant: "error",
            });
        }
    }

    const handleDeleteSubmit = async () => {
        const result = item && await deleteContainer({ isoCode: item.isoCode });
        if (result === 200) {
            Toast.show({
                title: "Thành công",
                message: `Đã xóa container "${formData.isoCode}"!`,
                variant: "success",
            });
            mutate?.();
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi xóa container "${formData.isoCode}"!`,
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
                    name="isoCode"
                    value={formData.isoCode}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="MSKU6035212..."
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <select
                    name="sizeType"
                    value={formData.sizeType}
                    onChange={(e) => handleSelectChange("sizeType", e.target.value)}
                    className={
                        "bg-transparent px-2 py-2 rounded-md focus:text-black dark:focus:text-white transition-all duration-200 " +
                        ((isEditing || !item) ? "border-[2px] border-gray-400 focus:border-blue-500 outline-orange-500" : "cursor-not-allowed border-none shadow-none")
                    }
                    disabled={!isEditing && !!item}
                >
                    <option value="20ft">20ft</option>
                    <option value="40ft">40ft</option>
                    <option value="45ft">45ft</option>
                </select>
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    type="number"
                    name="tareWeight"
                    value={formData.tareWeight}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="100..."
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    type="number"
                    name="maxPayload"
                    value={formData.maxPayload}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="1000..."
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <span>{formData.state}</span>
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