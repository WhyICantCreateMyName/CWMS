import Label from "../Label";

const CurrencyInput: React.FC<{
    id: string;
    name: string;
    value: number;
    label: string;
    description?: string;
    handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}> = ({ id, name, value, label, description, handleInputChange }) => {
    return (
        <div>
            <Label htmlFor={id}>{label}</Label>
            {description && (
                <p className="text-xs text-gray-400 mb-1">{description}</p>
            )}
            <input
                id={id}
                name={name}
                type="text"
                value={Number(value).toLocaleString("vi-VN")}
                onChange={(e) => {
                    // loại bỏ dấu chấm khi nhập để convert về số
                    const rawValue = e.target.value.replace(/\./g, "").replace(/,/g, "");
                    handleInputChange({
                        ...e,
                        target: { ...e.target, name, value: rawValue },
                    } as React.ChangeEvent<HTMLInputElement>);
                }}
                className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs outline-none focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
            />
        </div>
    );
};

export default CurrencyInput;