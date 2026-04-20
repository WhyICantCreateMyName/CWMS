import type { Metadata } from "next";
import ContractCreateForm from "@/components/core/dispatcher/contract/ContractCreateForm";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";

export const metadata: Metadata = {
  title: "Tạo hợp đồng | CWMS Dispatcher",
  description: "Tạo hợp đồng hợp tác mới với đối tác và khách hàng",
};

export default function CreateContractPage() {
  return (
    <div className="grid grid-cols-12 gap-4 md:gap-6">
      <div className="col-span-12">
        <PageBreadcrumb pageTitle="Tạo hợp đồng hợp tác" />
        <ContractCreateForm />
      </div>
    </div>
  );
}
