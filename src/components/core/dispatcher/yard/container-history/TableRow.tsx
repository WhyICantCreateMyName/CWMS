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
  NO,
  cargoType
}: { 
  item: SensorData; 
  NO: number;
  cargoType?: {
    minTemperature?: number;
    maxTemperature?: number;
    minHumidity?: number;
    maxHumidity?: number;
  };
}) {
  const temperature = item.temperature;
  const humidity = item.humidity;
  let isWarning = !!item.isWarning;

  if (cargoType) {
    if (cargoType.minTemperature != null && temperature != null && temperature < cargoType.minTemperature) isWarning = true;
    if (cargoType.maxTemperature != null && temperature != null && temperature > cargoType.maxTemperature) isWarning = true;
    if (cargoType.minHumidity != null && humidity != null && humidity < cargoType.minHumidity) isWarning = true;
    if (cargoType.maxHumidity != null && humidity != null && humidity > cargoType.maxHumidity) isWarning = true;
  }

  return (
    <TableRow>
      <TableCell className="px-4 py-3 text-gray-500 text-center text-theme-sm dark:text-gray-400">
        {NO}
      </TableCell>
      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
        {item.timestamp ? new Date(item.timestamp).toLocaleString('vi-VN') : "---"}
      </TableCell>
      <TableCell className="px-4 py-3 text-center text-theme-sm font-medium text-gray-800 dark:text-white/90">
        {temperature != null ? `${temperature.toFixed(1)}°C` : "---"}
      </TableCell>
      <TableCell className="px-4 py-3 text-center text-theme-sm font-medium text-gray-800 dark:text-white/90">
        {humidity != null ? `${humidity.toFixed(1)}%` : "---"}
      </TableCell>
      <TableCell className="px-4 py-3 text-center text-theme-sm">
        {isWarning ? (
          <Badge color="error">Cảnh báo</Badge>
        ) : (
          <Badge color="success">Bình thường</Badge>
        )}
      </TableCell>
    </TableRow>
  );
}
