import type { Metadata } from "next";
import JobOrderManager from "@/components/core/dispatcher/job-order";

export const metadata: Metadata = {
  title: "Lệnh điều xe | CWMS Dispatcher",
  description: "Quản lý lệnh điều xe - tạo, cập nhật trạng thái và theo dõi lệnh",
};

export default function JobOrderPage() {
  return (
    <div className="grid grid-cols-12 gap-4 md:gap-6">
      <div className="col-span-12">
        <JobOrderManager />
      </div>
    </div>
  );
}
