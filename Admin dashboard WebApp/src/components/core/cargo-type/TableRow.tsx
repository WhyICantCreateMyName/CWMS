import TableActionButton from "@/components/ui/button/TableActionButton";
import { TableRow, TableCell } from "@/components/ui/table";
import { useCargoType } from "@/hooks/useCargoType";
import { CargoTypeInterface } from "@/types";
import { useState } from "react";
import StatusChangeButton from "@/components/ui/button/StatusChangeButton";
import Input from "@/components/form/input/InputField";

type FormData = {
    type: string;
    status: string;
    minTemperature?: string;
    maxTemperature?: string;
    minHumidity?: string;
    maxHumidity?: string;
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
    const [formData, setFormData] = useState<FormData>({ 
        type: item?.type || "", 
        status: item?.status || "Active",
        minTemperature: item?.minTemperature?.toString() || "",
        maxTemperature: item?.maxTemperature?.toString() || "",
        minHumidity: item?.minHumidity?.toString() || "",
        maxHumidity: item?.maxHumidity?.toString() || "",
    });
    const [isEdited, setIsEdited] = useState(false);

    const { createCargoType, isCreatingCargoType, createError, updateCargoType, isUpdatingCargoType, updateError, deleteCargoType, isDeletingCargoType, deleteError } = useCargoType();

    const handleFormDataChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        !isEdited && setIsEdited(true);
    }

    const handleCreateSubmit = async () => {
        const result = await createCargoType({
            type: formData.type,
            minTemperature: formData.minTemperature ? parseFloat(formData.minTemperature) : undefined,
            maxTemperature: formData.maxTemperature ? parseFloat(formData.maxTemperature) : undefined,
            minHumidity: formData.minHumidity ? parseFloat(formData.minHumidity) : undefined,
            maxHumidity: formData.maxHumidity ? parseFloat(formData.maxHumidity) : undefined
        });
        
        if (result === 200) {
            setIsCreating?.(false);
            mutate?.();
        }
    }

    const handleUpdateSubmit = async () => {
        const result = item && await updateCargoType({
            typeId: item.typeId,
            type: formData.type,
            status: formData.status,
            minTemperature: formData.minTemperature ? parseFloat(formData.minTemperature) : undefined,
            maxTemperature: formData.maxTemperature ? parseFloat(formData.maxTemperature) : undefined,
            minHumidity: formData.minHumidity ? parseFloat(formData.minHumidity) : undefined,
            maxHumidity: formData.maxHumidity ? parseFloat(formData.maxHumidity) : undefined
        });
        if (result === 200) {
            setIsEditing(false);
            mutate?.();
        }
    }

    const handleDeleteSubmit = async () => {
        const result = item && await deleteCargoType({ typeId: item.typeId });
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
                    name="type"
                    value={formData.type}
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
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <div className="flex items-center gap-2">
                    <Input
                        variant="table"
                        name="minTemperature"
                        type="number"
                        value={formData.minTemperature}
                        onChange={handleFormDataChange}
                        disabled={!isEditing && !!item}
                        placeholder="Min"
                    />
                    <span className="text-gray-400">—</span>
                    <Input
                        variant="table"
                        name="maxTemperature"
                        type="number"
                        value={formData.maxTemperature}
                        onChange={handleFormDataChange}
                        disabled={!isEditing && !!item}
                        placeholder="Max"
                    />
                </div>
            </TableCell>
            <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
                <div className="flex items-center gap-2">
                    <Input
                        variant="table"
                        name="minHumidity"
                        type="number"
                        value={formData.minHumidity}
                        onChange={handleFormDataChange}
                        disabled={!isEditing && !!item}
                        placeholder="Min %"
                    />
                    <span className="text-gray-400">—</span>
                    <Input
                        variant="table"
                        name="maxHumidity"
                        type="number"
                        value={formData.maxHumidity}
                        onChange={handleFormDataChange}
                        disabled={!isEditing && !!item}
                        placeholder="Max %"
                    />
                </div>
            </TableCell>
        </TableRow>
    )
}