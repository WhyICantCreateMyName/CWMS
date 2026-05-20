import type { Metadata } from "next";
import InventoryLedgerTable from "@/components/core/dispatcher/inventory/Table";

export const metadata: Metadata = {
  title: "Sổ cái kho bãi | CWMS Dispatcher",
  description: "Theo dõi lịch sử và trạng thái vị trí container trong kho bãi",
};

export default function InventoryLedgerPage() {
  return (
    <div className="grid grid-cols-12 gap-4 md:gap-6">
      <div className="col-span-12">
        <InventoryLedgerTable />
      </div>
    </div>
  );
}
