import { TableCell, TableHeader, TableRow } from "@/components/ui/table";

export default function ContractTableHeader() {
  return (
    <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
      <TableRow>
        <TableCell
          isHeader
          className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400"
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
          className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
        >
          Số hiệu hợp đồng
        </TableCell>
        <TableCell
          isHeader
          className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
        >
          Khách hàng
        </TableCell>
        <TableCell
          isHeader
          className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400"
        >
          Thời hạn
        </TableCell>
        <TableCell
          isHeader
          className="px-5 py-3 font-medium text-gray-500 text-end text-theme-xs dark:text-gray-400"
        >
          LOLO 20ft
        </TableCell>
        <TableCell
          isHeader
          className="px-5 py-3 font-medium text-gray-500 text-end text-theme-xs dark:text-gray-400"
        >
          LOLO 40ft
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
