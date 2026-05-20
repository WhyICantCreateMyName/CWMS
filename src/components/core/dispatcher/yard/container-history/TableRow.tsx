import React from "react";
import { TableRow, TableCell } from "@/components/ui/table";
import Badge from "@/components/ui/badge/Badge";

interface SensorData {
  temperature?: number;
  humidity?: number;
  timestamp?: string;
  isWarning?: boolean;
}

export default function ContainerHistoryRow({ 
  item, 
  NO 
}: { 
  item: SensorData; 
  NO: number 
}) {
  return (
    <TableRow>
      <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
        {NO}
      </TableCell>
      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
        {item.timestamp ? new Date(item.timestamp).toLocaleString('vi-VN') : "---"}
      </TableCell>
      <TableCell className="px-4 py-3 text-center text-theme-sm font-medium text-gray-800 dark:text-white/90">
        {item.temperature != null ? `${item.temperature.toFixed(1)}°C` : "---"}
      </TableCell>
      <TableCell className="px-4 py-3 text-center text-theme-sm font-medium text-gray-800 dark:text-white/90">
        {item.humidity != null ? `${item.humidity.toFixed(1)}%` : "---"}
      </TableCell>
      <TableCell className="px-4 py-3 text-center text-theme-sm">
        {item.isWarning ? (
          <Badge color="error">Cảnh báo</Badge>
        ) : (
          <Badge color="success">Bình thường</Badge>
        )}
      </TableCell>
    </TableRow>
  );
}
