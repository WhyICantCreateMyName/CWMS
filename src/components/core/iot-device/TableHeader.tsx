import { TableCell, TableHeader, TableRow } from "@/components/ui/table";

export default function Header({ 
    isAllSelected, 
    onToggleAll 
}: { 
    isAllSelected: boolean, 
    onToggleAll: (val: boolean) => void 
}) {
    return (
        <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
            <TableRow>
                <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400"
                >
                    <input 
                        type="checkbox" 
                        className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                        checked={isAllSelected}
                        onChange={(e) => onToggleAll(e.target.checked)}
                    />
                </TableCell>
                <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400 max-w-[200px]"
                >
                    Chức năng
                </TableCell>
                <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400"
                >
                    STT
                </TableCell>
                <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400"
                >
                    Địa chỉ MAC
                </TableCell>
                <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400"
                >
                    Tên thiết bị
                </TableCell>
                <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400"
                >
                    Container gắn kèm
                </TableCell>
                <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400"
                >
                    Lần cuối hoạt động
                </TableCell>
                <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400"
                >
                    Trạng thái
                </TableCell>
            </TableRow>
        </TableHeader>
    );
}
