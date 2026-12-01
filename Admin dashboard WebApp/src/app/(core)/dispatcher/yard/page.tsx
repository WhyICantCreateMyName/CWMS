import type { Metadata } from "next";
import DispatcherYardManager from "@/components/core/dispatcher/yard";

export const metadata: Metadata = {
  title: "Sơ đồ bãi | CWMS Dispatcher",
  description: "Theo dõi sơ đồ bãi container 2D và tình trạng lấp đầy bãi theo thời gian thực",
};

export default function YardPage() {
  return (
    <div className="grid grid-cols-12 gap-4 md:gap-6">
      <div className="col-span-12">
        <DispatcherYardManager />
      </div>
    </div>
  );
}
