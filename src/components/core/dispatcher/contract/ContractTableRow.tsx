import React from "react";
import { TableRow, TableCell } from "@/components/ui/table";
import Badge from "@/components/ui/badge/Badge";
import TableActionButton from "@/components/ui/button/TableActionButton";
import { ContractInterface } from "@/types";
import { useContract } from "@/hooks/useContract";
import { Toast } from "@/context/ToastContext";

interface ContractTableRowProps {
  item: ContractInterface.Contract;
  NO: number;
  mutate: () => void;
}

const ContractTableRow: React.FC<ContractTableRowProps> = ({
  item,
  NO,
  mutate,
}) => {
  const { deleteContract, isDeletingContract } = useContract();

  const handleDelete = async () => {
    if (!window.confirm(`Bạn có chắc muốn xóa hợp đồng "${item.contractNumber}"?`)) {
      return;
    }

    try {
      const status = await deleteContract({ contractId: item.contractId });
      if (status === 200 || status === 204) {
        Toast.show({
          title: "Thành công",
          message: `Đã xóa hợp đồng "${item.contractNumber}"`,
          variant: "success",
        });
        mutate();
      } else {
        Toast.show({
          title: "Lỗi",
          message: "Không thể xóa hợp đồng này.",
          variant: "error",
        });
      }
    } catch (error) {
      Toast.show({
        title: "Lỗi",
        message: "Lỗi hệ thống khi xóa hợp đồng.",
        variant: "error",
      });
    }
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("vi-VN");
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  return (
    <TableRow>
      <TableCell className="px-5 py-3 text-center">
        <TableActionButton
          onDeleteClick={handleDelete}
          // For now, view/edit can be added later or linked to a detail page
        />
      </TableCell>
      <TableCell className="px-5 py-3 text-center text-gray-500 dark:text-gray-400">
        {NO}
      </TableCell>
      <TableCell className="px-5 py-3 font-medium text-gray-800 dark:text-white/90">
        {item.contractNumber}
      </TableCell>
      <TableCell className="px-5 py-3 text-gray-500 dark:text-gray-400">
        {item.customer?.companyName || "N/A"}
      </TableCell>
      <TableCell className="px-5 py-3 text-center text-gray-500 dark:text-gray-400">
        <div className="flex flex-col text-xs">
          <span>{formatDate(item.startDate)}</span>
          <span className="text-gray-300 dark:text-gray-600">to</span>
          <span>{formatDate(item.endDate)}</span>
        </div>
      </TableCell>
      <TableCell className="px-5 py-3 text-end font-medium text-gray-800 dark:text-white/80">
        {formatCurrency(item.lolo20ftFee)}
      </TableCell>
      <TableCell className="px-5 py-3 text-end font-medium text-gray-800 dark:text-white/80">
        {formatCurrency(item.lolo40ftFee)}
      </TableCell>
      <TableCell className="px-5 py-3 text-center">
        <Badge
          color={item.status === "Active" ? "success" : "light"}
          variant="light"
          size="sm"
        >
          {item.status === "Active" ? "Đang hiệu lực" : "Hết hạn/Hủy"}
        </Badge>
      </TableCell>
    </TableRow>
  );
};

export default ContractTableRow;
