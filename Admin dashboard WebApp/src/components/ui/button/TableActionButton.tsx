import { DeleteIcon, EditNoteIcon } from "@/icons";
import Button from "./Button";

export default function TableActionButtons({
    isCreating = false,
    setIsCreating,
    onCreateClick,
    isEditing = false,
    setIsEditing,
    onApplyEditClick,
    onEditClick,
    onDeleteClick,
    labels = {}
}: {
    isCreating?: boolean;
    setIsCreating?: (value: boolean) => void;
    onCreateClick?: () => void;
    isEditing?: boolean;
    setIsEditing?: (value: boolean) => void;
    onApplyEditClick?: () => void;
    onEditClick?: () => void;
    onDeleteClick?: () => void;
    labels?: {
        create?: string;
        cancel?: string;
        apply?: string;
        edit?: string;
        delete?: string;
    };
}) {
    if (isCreating) {
        return (
            <div className="inline-flex items-center gap-1 p-1 bg-gray-100/80 rounded-lg border border-gray-200/60 dark:bg-gray-800/80 dark:border-gray-700">
                <Button
                    variant="primary"
                    size="sm"
                    className="!py-2 !px-3 shadow-sm"
                    onClick={onCreateClick}
                >
                    {labels.create || "Thêm"}
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    className="!py-2 !px-3 border-transparent bg-transparent shadow-none hover:bg-gray-200/80 dark:hover:bg-gray-700 text-gray-600"
                    onClick={() => setIsCreating?.(false)}
                >
                    {labels.cancel || "Hủy"}
                </Button>
            </div>
        )
    }
    return (
        <div className="inline-flex items-center gap-1 p-1 bg-gray-100/80 rounded-lg border border-gray-200/60 dark:bg-gray-800/80 dark:border-gray-700">
            {isEditing ? (
                <>
                    <Button
                        variant="primary"
                        size="sm"
                        className="!py-2 !px-3 shadow-sm"
                        onClick={onApplyEditClick}
                    >
                        {labels.apply || "Áp dụng"}
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        className="!py-2 !px-3 border-transparent bg-transparent shadow-none hover:bg-gray-200/80 dark:hover:bg-gray-700 text-gray-600"
                        onClick={() => setIsEditing?.(false)}
                    >
                        {labels.cancel || "Hủy"}
                    </Button>
                </>
            ) : (
                <>
                    <Button
                        variant="outline"
                        size="sm"
                        className="!py-2 !px-3 border-transparent bg-transparent shadow-none hover:bg-white hover:shadow-sm dark:hover:bg-gray-700 text-gray-700"
                        onClick={onEditClick}
                    >
                        {labels.edit || "Sửa"}
                    </Button>

                    <div className="w-px h-4 bg-gray-300 dark:bg-gray-600 mx-0.5"></div>

                    <Button
                        variant="outline"
                        size="sm"
                        className="!py-2 !px-3 border-transparent bg-transparent shadow-none !text-red-600 hover:bg-red-50 hover:!text-red-700 dark:hover:bg-red-500/10"
                        onClick={onDeleteClick}
                    >
                        {labels.delete || "Xóa"}
                    </Button>
                </>
            )}
        </div>
    );
}