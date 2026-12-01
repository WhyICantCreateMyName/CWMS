import type { Metadata } from "next";
import ContractTable from "@/components/core/dispatcher/contract/ContractTable";

export const metadata: Metadata = {
  title: "Danh sách hợp đồng | CWMS Dispatcher",
  description: "Quản lý danh sách hợp đồng đối tác và khách hàng",
};

export default function ContractListPage() {
  return (
    <div className="grid grid-cols-12 gap-4 md:gap-6">
      <div className="col-span-12">
        <ContractTable />
      </div>
    </div>
  );
}
