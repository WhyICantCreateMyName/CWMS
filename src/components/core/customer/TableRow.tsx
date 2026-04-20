"use client";

import TableActionButton from "@/components/ui/button/TableActionButton";
import { TableRow, TableCell } from "@/components/ui/table";
import { Toast } from "@/context/ToastContext";
import { useCustomer } from "@/hooks/useCustomer";
import { ChevronLeftIcon } from "@/icons";
import { CustomerInterface } from "@/types";
import { useState } from "react";
import StatusChangeButton from "@/components/ui/button/StatusChangeButton";

type FormData = {
    companyName: string;
    email: string;
    phone: string;
    taxCode: string;
    status: string;
}

import Input from "@/components/form/input/InputField";

export default function CustomerRow({
    item,
    NO,
    mutate,
    setIsCreating
}: {
    item?: CustomerInterface.Customer;
    NO?: number;
    mutate?: () => void;
    setIsCreating?: (value: boolean) => void;
}) {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<FormData>({
        companyName: item?.companyName || "",
        email: item?.email || "",
        phone: item?.phone || "",
        taxCode: item?.taxCode || "",
        status: item?.status || "Active"
    });
    const [isEdited, setIsEdited] = useState(false);

    const { createCustomer, updateCustomer, deleteCustomer } = useCustomer();

    const handleFormDataChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        !isEdited && setIsEdited(true);
    }

    const handleSelectChange = (name: string, value: string) => {
        setFormData({ ...formData, [name]: value });
        !isEdited && setIsEdited(true);
    }

    const handleCreateSubmit = async () => {
        const result = await createCustomer(formData as CustomerInterface.CreateCustomer);
        setIsCreating?.(false);
        if (result === 200) {
            Toast.show({
                title: "Thành công",
                message: `Đã thêm mới khách hàng "${formData.companyName}"!`,
                variant: "success",
            });
            mutate?.();
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi thêm mới khách hàng "${formData.companyName}"!`,
                variant: "error",
            });
        }
    }

    const handleUpdateSubmit = async () => {
        const result = item && await updateCustomer({ id: item.customerId, data: formData });
        if (result === 200) {
            setIsEditing(false);
            Toast.show({
                title: "Thành công",
                message: `Đã cập nhật khách hàng "${formData.companyName}"!`,
                variant: "success",
            });
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi cập nhật khách hàng "${formData.companyName}"!`,
                variant: "error",
            });
        }
    }

    const handleDeleteSubmit = async () => {
        const result = item && await deleteCustomer({ id: item.customerId });
        if (result === 200) {
            Toast.show({
                title: "Thành công",
                message: `Đã xóa khách hàng "${formData.companyName}"!`,
                variant: "success",
            });
            mutate?.();
        }
        else {
            Toast.show({
                title: "Lỗi",
                message: `Có lỗi xảy ra khi xóa khách hàng "${formData.companyName}"!`,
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
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="Tên công ty"
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    name="email"
                    value={formData.email}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="Email"
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    name="phone"
                    value={formData.phone}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="Số điện thoại"
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                <Input
                    variant="table"
                    name="taxCode"
                    value={formData.taxCode}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="Mã số thuế"
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <StatusChangeButton
                    value={formData.status}
                    onChange={(newStatus) => handleSelectChange("status", newStatus)}
                    disabled={!isEditing && !!item}
                />
            </TableCell>
        </TableRow>
    )
}
