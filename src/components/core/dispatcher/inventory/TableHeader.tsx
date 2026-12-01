import { TableCell, TableHeader, TableRow } from "@/components/ui/table";

export default function InventoryLedgerHeader() {
    return (
        <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
            <TableRow>
                <TableCell className="px-5 py-4 text-start text-theme-xs font-semibold text-gray-500 uppercase dark:text-gray-400">
                    CONTAINER
                </TableCell>
                <TableCell className="px-5 py-4 text-start text-theme-xs font-medium text-gray-500 uppercase dark:text-gray-400">
                    Vị trí
                </TableCell>
                <TableCell className="px-5 py-4 text-start text-theme-xs font-medium text-gray-500 uppercase dark:text-gray-400">
                    Trạng thái
                </TableCell>
                <TableCell className="px-5 py-4 text-start text-theme-xs font-medium text-gray-500 uppercase dark:text-gray-400">
                    Thời gian vào
                </TableCell>
                <TableCell className="px-5 py-4 text-start text-theme-xs font-medium text-gray-500 uppercase dark:text-gray-400">
                    Thời gian ra
                </TableCell>
                <TableCell className="px-5 py-4 text-start text-theme-xs font-medium text-gray-500 uppercase dark:text-gray-400">
                    Khối lượng
                </TableCell>
                <TableCell className="px-5 py-4 text-right text-theme-xs font-medium text-gray-500 uppercase dark:text-gray-400">
                    Hành động
                </TableCell>
            </TableRow>
        </TableHeader>
    );
}
