import Input from "@/components/form/input/InputField";
import Select from "@/components/form/Select";
import TableActionButton from "@/components/ui/button/TableActionButton";
import { TableRow, TableCell } from "@/components/ui/table";
import { Toast } from "@/context/ToastContext";
import { useUser } from "@/hooks/useUser";
import { UserInterface } from "@/types";
import { useState } from "react";
import StatusChangeButton from "@/components/ui/button/StatusChangeButton";

type FormData = {
    username: string;
    roleId: number;
    password?: string;
    fullName: string;
    phone?: string;
    licenseClass?: string;
    email: string;
    status: string;
}

export default function Row({
    item,
    NO,
    mutate,
    setIsCreating
}: {
    item?: UserInterface.User;
    NO?: number;
    mutate?: () => void;
    setIsCreating?: (value: boolean) => void;
}) {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<FormData>({
        username: item?.username || "",
        roleId: item?.role?.roleId || 0,
        fullName: item?.fullName || "",
        password: "",
        phone: item?.phone || "",
        licenseClass: item?.licenseClass || "",
        email: item?.email || "",
        status: item?.status || "Active"
    });
    const [isEdited, setIsEdited] = useState(false);

    const { createUser, isCreatingUser, updateUser, isUpdatingUser, deleteUser, isDeletingUser } = useUser();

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
        if (!formData.password) {
            Toast.show({
                title: "Lỗi",
                message: `Mật khẩu không được bỏ trống!`,
                variant: "error",
            });
            return;
        }
        const result = await createUser({
            username: formData.username,
            password: formData.password,
            roleId: formData.roleId,
            fullName: formData.fullName,
            phone: formData.phone,
            licenseClass: formData.licenseClass,
            email: formData.email,
        });
        setIsCreating?.(false);
        if (result === 200) {
            Toast.show({
                title: "Thành công",
                message: `Đã thêm mới tài khoản "${formData.fullName}"!`,
                variant: "success",
            });
            mutate?.();
        }
        else if (result === 409) {
            Toast.show({
                title: "Lỗi",
                message: `Tài khoản "${formData.fullName}" đã tồn tại!`,
                variant: "error",
            });
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi thêm mới tài khoản "${formData.fullName}"!`,
                variant: "error",
            });
        }
    }

    const handleUpdateSubmit = async () => {
        const result = item && await updateUser({ userId: item.userId, data: { ...formData } });
        if (result === 200) {
            setIsEditing(false);
            Toast.show({
                title: "Thành công",
                message: `Đã cập nhật tài khoản "${formData.fullName}"!`,
                variant: "success",
            });
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi cập nhật tài khoản "${formData.fullName}"!`,
                variant: "error",
            });
        }
    }

    const handleDeleteSubmit = async () => {
        const result = item && await deleteUser({ userId: item.userId });
        if (result === 200) {
            Toast.show({
                title: "Thành công",
                message: `Đã xóa tài khoản "${formData.fullName}"!`,
                variant: "success",
            });
            mutate?.();
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi xóa tài khoản "${formData.fullName}"!`,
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
                    name="username"
                    value={formData.username}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="Tên đăng nhập..."
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    name="password"
                    value={formData.password}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder={item ? "Bỏ trống nếu không đổi." : "Mật khẩu..."}
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <select
                    name="roleId"
                    className={
                        "bg-transparent px-2 py-2 rounded-md focus:text-black dark:focus:text-white " +
                        ((isEditing || !item) ? "border-[2px] border-gray-400 focus:border-blue-500 outline-orange-500" : "cursor-not-allowed border-none")
                    }
                    value={formData.roleId}
                    onChange={(e: any) => handleSelectChange("roleId", e.target.value)}
                    disabled={!isEditing && !!item}
                >
                    <option value={1}>Admin</option>
                    <option value={2}>Điều phối viên</option>
                    <option value={3}>Quản lý kho</option>
                    <option value={4}>Tài xế</option>
                </select>
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="Nguyễn Văn A..."
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    name="phone"
                    value={formData.phone}
                    onChange={handleFormDataChange}
                    onKeyDown={(e) => {
                        const input = e.currentTarget;
                        if (!/[0-9]/.test(e.key)) {
                            e.preventDefault();
                        }
                        if (input.value.length >= 13 && e.key !== "Backspace" && e.key !== "Delete" && e.key !== "ArrowLeft" && e.key !== "ArrowRight") {
                            e.preventDefault();
                        }

                    }}
                    disabled={!isEditing && !!item}
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="abcxyz@gmail.com..."
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    name="licenseClass"
                    value={formData.licenseClass}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="C1, C2..."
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
