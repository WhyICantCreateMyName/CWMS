export default function StatusChangeButton({
    value,
    onChange,
    disabled = false
}: {
    value: string;
    onChange: (status: string) => void;
    disabled?: boolean;
}) {
    const handleToggle = () => {
        if (disabled) return;
        const newStatus = value === "Active" ? "Inactive" : "Active";
        onChange(newStatus);
    };

    return (
        <button
            onClick={handleToggle}
            disabled={disabled}
            className={`px-3 py-1 rounded-full text-sm font-medium ${
                value === "Active"
                    ? "bg-green-100 text-green-800 border border-green-300"
                    : "bg-red-100 text-red-800 border border-red-300"
            } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
        >
            {value === "Active" ? "Đang hoạt động" : "Không hoạt động"}
        </button>
    )
}