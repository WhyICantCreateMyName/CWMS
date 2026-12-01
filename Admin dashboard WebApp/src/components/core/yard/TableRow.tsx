import TableActionButton from "@/components/ui/button/TableActionButton";
import { TableRow, TableCell } from "@/components/ui/table";
import { useYard } from "@/hooks/useYard";
import { ChevronLeftIcon, ChevronRightIcon } from "@/icons";
import { YardInterface } from "@/types";
import { useState } from "react";
import StatusChangeButton from "@/components/ui/button/StatusChangeButton";
import DragSelectImage from "@/components/ui/images/DragSelectImage";
import constants from "@/constants";
import MapPicker from "@/components/core/dispatcher/job-order/MapPicker";
import { MapPin } from "lucide-react";

type FormData = {
    yardName: string;
    address: string;
    status: string;
    latitude: string;
    longitude: string;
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
        status: item?.status || "Active",
        latitude: item?.latitude?.toString() || "",
        longitude: item?.longitude?.toString() || ""
    });
    const [isEdited, setIsEdited] = useState(false);
    const [showMapPicker, setShowMapPicker] = useState(false);

    const { createYard, updateYard, deleteYard } = useYard();

    const handleFormDataChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        !isEdited && setIsEdited(true);
    }

    const handleCreateSubmit = async () => {
        const result = await createYard({
            yardName: formData.yardName,
            address: formData.address,
            _2dMap: _2dMapImage,
            latitude: formData.latitude ? parseFloat(formData.latitude) : undefined,
            longitude: formData.longitude ? parseFloat(formData.longitude) : undefined
        });

        if (result === 200) {
            setIsCreating?.(false);
            mutate?.();
        }
    }

    const handleUpdateSubmit = async () => {
        const result = item && await updateYard({
            yardId: item.yardId,
            data: {
                _2dMap: _2dMapImage,
                yardName: formData.yardName,
                address: formData.address,
                status: formData.status,
                latitude: formData.latitude ? parseFloat(formData.latitude) : undefined,
                longitude: formData.longitude ? parseFloat(formData.longitude) : undefined
            }
        });
        if (result === 200) {
            setIsEditing(false);
            mutate?.();
        }
    }

    const handleDeleteSubmit = async () => {
        const result = item && await deleteYard({ yardId: item.yardId });
        if (result === 200) {
            mutate?.();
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
                <div className="flex items-center justify-start gap-2">
                    <input
                        type="text"
                        name="address"
                        value={formData.address}
                        onChange={handleFormDataChange}
                        className={
                            "bg-transparent px-2 py-2 rounded-md focus:text-black dark:focus:text-white flex-1 min-w-[200px] " +
                            ((isEditing || !item) ? "border-[2px] border-gray-400 focus:border-blue-500 outline-orange-500" : "cursor-not-allowed border-none")
                        }
                        disabled={!isEditing && !!item}
                        placeholder="Khu công nghệ cao..."
                    />
                    {(isEditing || !item) && (
                        <>
                            <button
                                type="button"
                                onClick={() => setShowMapPicker(true)}
                                className="px-2.5 py-2 bg-brand-50 hover:bg-brand-100 dark:bg-brand-500/10 dark:hover:bg-brand-500/20 text-brand-500 hover:text-brand-600 rounded-lg text-xs font-semibold transition-all border border-brand-200/50 dark:border-brand-500/20 flex items-center gap-1 shrink-0 animate-pulse-subtle"
                                title="Chọn từ bản đồ"
                            >
                                <MapPin className="w-3.5 h-3.5" /> Bản đồ {formData.latitude && formData.longitude ? "✓" : ""}
                            </button>
                            {showMapPicker && (
                                <MapPicker
                                    initialLat={formData.latitude ? parseFloat(formData.latitude) : undefined}
                                    initialLng={formData.longitude ? parseFloat(formData.longitude) : undefined}
                                    initialName={formData.address || ""}
                                    title="Chọn vị trí kho bãi"
                                    yards={[]}
                                    onClose={() => setShowMapPicker(false)}
                                    onConfirm={(lat, lng, name) => {
                                        setFormData((prev) => ({
                                            ...prev,
                                            latitude: lat.toFixed(6),
                                            longitude: lng.toFixed(6),
                                            address: !item ? name : prev.address
                                        }));
                                        setIsEdited(true);
                                        setShowMapPicker(false);
                                    }}
                                />
                            )}
                        </>
                    )}
                </div>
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
