import ContainerHistoryTable from "@/components/core/dispatcher/yard/container-history/Table";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lịch sử Container | CWMS Dispatcher",
  description: "Truy xuất lịch sử nhiệt độ, độ ẩm và vị trí của Container",
};

export default function ContainerHistoryPage({ params }: { params: { "iso-code": string } }) {
  const isoCode = params["iso-code"];

  return (
    <div className="grid grid-cols-12 gap-4 md:gap-6">
      <div className="col-span-12">
        <ContainerHistoryTable isoCode={isoCode} />
      </div>
    </div>
  );
}
