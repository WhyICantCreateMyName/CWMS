import Input from "@/components/form/input/InputField";
import Select from "@/components/form/Select";
import TableActionButton from "@/components/ui/button/TableActionButton";
import { TableRow, TableCell } from "@/components/ui/table";
import { useContainer } from "@/hooks/useContainer";
import { ContainerInterface } from "@/types";
import { useState } from "react";
import StatusChangeButton from "@/components/ui/button/StatusChangeButton";
import { Toast } from "@/context/ToastContext";
import { parseIsoSizeType } from "@/constants/isoMapping";
import IsoSizeTypeHelpTable from "./IsoSizeTypeHelpTable";
import { Search, X } from "lucide-react";
import { isValidContainerISO6346, calculateISO6346CheckDigit } from "@/utils";

type FormData = {
    isoCode: string;
    sizeType: string;
    tareWeight: number;
    maxPayload: number;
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
    const [showHelp, setShowHelp] = useState(false);
    const [formData, setFormData] = useState<FormData>({
        isoCode: item?.isoCode || "",
        sizeType: item?.sizeType || "20G1",
        tareWeight: item?.tareWeight || 0,
        maxPayload: item?.maxPayload || 0,
        status: item?.status || "Active"
    });
    const [isEdited, setIsEdited] = useState(false);

    const { createContainer, isCreatingContainer, createError, updateContainer, isUpdatingContainer, updateError, deleteContainer, isDeletingContainer, deleteError } = useContainer();

    const handleFormDataChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        let newValue = type === 'checkbox' ? checked : value;

        if (name === "isoCode" && typeof newValue === "string") {
            const normalized = newValue.replace(/\s+/g, "").toUpperCase();
            const prevVal = formData.isoCode || "";
            if (normalized.length === 10 && prevVal.length === 9) {
                const checkDigit = calculateISO6346CheckDigit(normalized);
                if (checkDigit !== null) {
                    newValue = normalized + checkDigit;
                }
            } else {
                newValue = normalized;
            }
        }

        setFormData({ ...formData, [name]: newValue });
        !isEdited && setIsEdited(true);
    }

    const handleSelectChange = (name: string, value: string) => {
        setFormData({ ...formData, [name]: value });
        !isEdited && setIsEdited(true);
    }

    const handleCreateSubmit = async () => {
        if (!isValidContainerISO6346(formData.isoCode)) {
            Toast.show({
                title: "Lỗi định dạng container",
                message: "Mã container không hợp lệ theo chuẩn ISO 6346 (4 chữ cái + 7 chữ số, mã nhóm U/J/Z).",
                variant: "error"
            });
            return;
        }

        const result = await createContainer({ isoCode: formData.isoCode, sizeType: formData.sizeType, weight: formData.tareWeight, maxPayload: formData.maxPayload });

        if (result === 200) {
            setIsCreating?.(false);
            mutate?.();
        }
    }

    const handleUpdateSubmit = async () => {
        const result = item && await updateContainer({ isoCode: item.isoCode, data: { sizeType: formData.sizeType, weight: formData.tareWeight, maxPayload: formData.maxPayload, status: formData.status } });
        if (result === 200) {
            setIsEditing(false);
            mutate?.();
        }
    }

    const handleDeleteSubmit = async () => {
        const result = item && await deleteContainer({ isoCode: item.isoCode });
        if (result === 200) {
            mutate?.();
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
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400 relative">
                {isEditing || !item ? (
                    <div className="relative inline-block">
                        <div className="flex items-center gap-1">
                            <input
                                type="text"
                                name="sizeType"
                                maxLength={4}
                                placeholder="Mã ISO (VD: 22G1)"
                                value={formData.sizeType}
                                onChange={(e) => handleSelectChange("sizeType", e.target.value.toUpperCase())}
                                onBlur={() => {
                                    if (formData.sizeType && !parseIsoSizeType(formData.sizeType)) {
                                        Toast.show({
                                            title: "Cảnh báo mã kích thước",
                                            message: `Mã kích thước container "${formData.sizeType}" không tồn tại trong hệ thống.`,
                                            variant: "error"
                                        });
                                    }
                                }}
                                className="bg-transparent w-24 px-2 py-1.5 rounded-md border-[2px] border-gray-400 focus:border-blue-500 outline-orange-500 text-center text-xs uppercase"
                            />
                            <button
                                type="button"
                                onClick={() => setShowHelp(!showHelp)}
                                className="p-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-500"
                                title="Bảng tra cứu mã kích thước ISO"
                            >
                                <Search className="w-4 h-4" />
                            </button>
                        </div>
                        {showHelp && (
                            <div className="absolute right-0 z-50 mt-2 w-80 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xl rounded-xl p-2 text-left animate-in fade-in duration-200">
                                <div className="flex justify-between items-center px-1 mb-1.5">
                                    <span className="font-bold text-xs text-gray-800 dark:text-white">Tra cứu mã kích thước ISO</span>
                                    <button
                                        type="button"
                                        onClick={() => setShowHelp(false)}
                                        className="text-gray-400 hover:text-gray-600"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                                <IsoSizeTypeHelpTable value={formData.sizeType} />
                            </div>
                        )}
                    </div>
                ) : (
                    <span className="font-bold bg-gray-100 dark:bg-gray-800/80 px-2 py-1 rounded text-xs text-brand-600 dark:text-brand-400">
                        {formData.sizeType}
                    </span>
                )}
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400 items-center">
                <Input
                    variant="table"
                    type="number"
                    name="tareWeight"
                    value={formData.tareWeight}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="100..."
                    textAlign="right"
                    suffix="Tấn"
                    className="w-20"
                />
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400 items-center">
                <Input
                    variant="table"
                    type="number"
                    name="maxPayload"
                    value={formData.maxPayload}
                    onChange={handleFormDataChange}
                    disabled={!isEditing && !!item}
                    placeholder="1000..."
                    textAlign="right"
                    suffix="Tấn"
                    className="w-20"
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