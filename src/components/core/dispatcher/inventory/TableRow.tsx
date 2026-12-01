import { TableCell, TableRow } from "@/components/ui/table";
import { InventoryLedgerInterface } from "@/types";
import Badge from "@/components/ui/badge/Badge";

interface TableRowProps {
    item: any; // Use any for now as the API returns enriched data
}

const STATUS_COLOR: Record<string, "success" | "warning" | "info" | "error" | "light"> = {
    IN_YARD: "success",
    EXPORTED: "info",
    MOVED: "light",
};

const STATUS_TEXT: Record<string, string> = {
    IN_YARD: "Đang lưu bãi",
    EXPORTED: "Đã xuất bãi",
    MOVED: "Đã di chuyển",
};

export default function InventoryLedgerRow({ item }: TableRowProps) {
    const statusColor = STATUS_COLOR[item.status] || "light";
    const statusText = STATUS_TEXT[item.status] || item.status;

    const formatDateTime = (dateStr: string | Date | undefined) => {
        if (!dateStr) return "—";
        const date = new Date(dateStr);
        return date.toLocaleString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const formatOccupiedPos = (occupiedPosStr: any) => {
        if (!occupiedPosStr) return "N/A";
        try {
            const pos = typeof occupiedPosStr === "string" ? JSON.parse(occupiedPosStr) : occupiedPosStr;
            if (pos && typeof pos === "object") {
                const bay = pos.bay !== undefined ? pos.bay : pos.Bay;
                const row = pos.row !== undefined ? pos.row : pos.Row;
                const tier = pos.tier !== undefined ? pos.tier : pos.Tier;
                if (bay !== undefined && row !== undefined && tier !== undefined) {
                    const bayStr = String(bay).padStart(2, '0');
                    return `Bay ${bayStr} - Row ${row} - Tier ${tier}`;
                }
            }
        } catch (e) {
            console.error(e);
        }
        return typeof occupiedPosStr === "string" ? occupiedPosStr : JSON.stringify(occupiedPosStr);
    };

    return (
        <TableRow className="border-b border-gray-100 dark:border-white/[0.05]">
            <TableCell className="px-5 py-4 text-start text-theme-sm text-gray-800 dark:text-white/90">
                <div className="flex flex-col">
                    <span className="font-bold text-gray-900 dark:text-white">{item.isoCode}</span>
                    <span className="text-xs text-gray-400">{item.containerType || "—"}</span>
                </div>
            </TableCell>
            <TableCell className="px-5 py-4 text-start text-theme-sm text-gray-600 dark:text-gray-400">
                <div className="flex flex-col">
                    <span className="font-medium">{item.blockName || `Block ${item.blockId}`}</span>
                    <span className="text-xs text-brand-500 font-mono">{formatOccupiedPos(item.occupiedPos)}</span>
                </div>
            </TableCell>
            <TableCell className="px-5 py-4 text-start text-theme-sm text-gray-600 dark:text-gray-400">
                <Badge color={statusColor} size="sm" variant="light">
                    {statusText}
                </Badge>
            </TableCell>
            <TableCell className="px-5 py-4 text-start text-theme-sm text-gray-600 dark:text-gray-400">
                {formatDateTime(item.gateInTime)}
            </TableCell>
            <TableCell className="px-5 py-4 text-start text-theme-sm text-gray-600 dark:text-gray-400">
                {formatDateTime(item.gateOutTime)}
            </TableCell>
            <TableCell className="px-5 py-4 text-start text-theme-sm text-gray-600 dark:text-gray-400">
                {item.cargoWeight?.toLocaleString()} TẤN
            </TableCell>
            <TableCell className="px-5 py-4 text-right">
                <button
                    className="px-2.5 py-1.5 text-xs font-medium text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800 rounded-lg hover:bg-brand-50 dark:hover:bg-brand-500/10 transition-colors"
                >
                    Xem chi tiết
                </button>
            </TableCell>
        </TableRow>
    );
}
