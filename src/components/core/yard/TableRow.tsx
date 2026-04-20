import TableActionButton from "@/components/ui/button/TableActionButton";
import { TableRow, TableCell } from "@/components/ui/table";
import { Toast } from "@/context/ToastContext";
import { useYard } from "@/hooks/useYard";
import { ChevronLeftIcon, ChevronRightIcon } from "@/icons";
import { YardInterface } from "@/types";
import { useState } from "react";
import StatusChangeButton from "@/components/ui/button/StatusChangeButton";
import DragSelectImage from "@/components/ui/images/DragSelectImage";
import constants from "@/constants";

type FormData = {
    yardName: string;
    address: string;
    status: string;
}

export default function Row({
    item,
    NO,
    mutate,
    setIsCreating
}: {
    item?: YardInterface.Yard;
    NO?: number;
    mutate?: () => void;
    setIsCreating?: (value: boolean) => void;
}) {
    const [isEditing, setIsEditing] = useState(false);
    const [_2dMapImage, set2dMapImage] = useState<File | null>(null);
    const [formData, setFormData] = useState<FormData>({
        yardName: item?.yardName || "",
        address: item?.address || "",
        status: item?.status || "Active"
    });
    const [isEdited, setIsEdited] = useState(false);

    const { createYard, updateYard, deleteYard } = useYard();

    const handleFormDataChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        !isEdited && setIsEdited(true);
    }

    const handleCreateSubmit = async () => {
        const result = await createYard({ yardName: formData.yardName, address: formData.address, _2dMap: _2dMapImage });
        setIsCreating?.(false);
        if (result === 200) {
            Toast.show({
                title: "Thành công",
                message: `Đã thêm mới bãi "${formData.yardName}"!`,
                variant: "success",
            });
            mutate?.();
        }
        else if (result === 409) {
            Toast.show({
                title: "Lỗi",
                message: `Bãi "${formData.yardName}" đã tồn tại!`,
                variant: "error",
            });
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi thêm mới bãi "${formData.yardName}"!`,
                variant: "error",
            });
        }
    }

    const handleUpdateSubmit = async () => {
        const result = item && await updateYard({ yardId: item.yardId, data: { _2dMap: _2dMapImage, ...formData } });
        if (result === 200) {
            setIsEditing(false);
            Toast.show({
                title: "Thành công",
                message: `Đã cập nhật bãi "${formData.yardName}"!`,
                variant: "success",
            });
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi cập nhật bãi "${formData.yardName}"!`,
                variant: "error",
            });
        }
    }

    const handleDeleteSubmit = async () => {
        const result = item && await deleteYard({ yardId: item.yardId });
        if (result === 200) {
            Toast.show({
                title: "Thành công",
                message: `Đã xóa bãi "${formData.yardName}"!`,
                variant: "success",
            });
            mutate?.();
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi xóa bãi "${formData.yardName}"!`,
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
                <input
                    type="text"
                    name="yardName"
                    value={formData.yardName}
                    onChange={handleFormDataChange}
                    className={
                        "bg-transparent px-2 py-2 rounded-md focus:text-black dark:focus:text-white " +
                        ((isEditing || !item) ? "border-[2px] border-gray-400 focus:border-blue-500 outline-orange-500" : "cursor-not-allowed border-none")
                    }
                    disabled={!isEditing && !!item}
                    placeholder="Bãi A..."
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleFormDataChange}
                    className={
                        "bg-transparent px-2 py-2 rounded-md focus:text-black dark:focus:text-white " +
                        ((isEditing || !item) ? "border-[2px] border-gray-400 focus:border-blue-500 outline-orange-500" : "cursor-not-allowed border-none")
                    }
                    disabled={!isEditing && !!item}
                    placeholder="Khu công nghệ cao..."
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <DragSelectImage
                    id={item ? "Yards " + item.yardId : "New Yard"}
                    disabled={!isEditing && !!item}
                    src={item?._2dMapUrl}
                    placehodler="2D Map..."
                    onFileChange={set2dMapImage}
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                {item && <a href={constants.routes.block(item.yardId.toString())} className="flex items-center hover:text-orange-500 fill-orange-500">
                    Đi <ChevronRightIcon className="fill-gray-500 dark:fill-gray-400" />
                </a>}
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
