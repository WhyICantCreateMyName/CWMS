import React from "react";
import { TableHeader, TableRow, TableCell } from "@/components/ui/table";

export default function ContainerHistoryHeader() {
  return (
    <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
      <TableRow>
        <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400">
          STT
        </TableCell>
        <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">
          Thời gian
        </TableCell>
        <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400">
          Nhiệt độ (°C)
        </TableCell>
        <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400">
          Độ ẩm (%)
        </TableCell>
        <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400">
          Trạng thái
        </TableCell>
      </TableRow>
    </TableHeader>
  );
}
