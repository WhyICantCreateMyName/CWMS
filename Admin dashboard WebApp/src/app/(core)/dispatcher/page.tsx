import type { Metadata } from "next";
import DispatcherDashboard from "@/components/core/dispatcher/DispatcherDashboard";

export const metadata: Metadata = {
  title: "Dashboard | CWMS Dispatcher",
  description: "Tổng quan điều phối lệnh xe và tình trạng bãi container",
};

export default function DispatcherPage() {
  return (
    <div className="grid grid-cols-12 gap-4 md:gap-6">
      <div className="col-span-12">
        <DispatcherDashboard />
      </div>
    </div>
  );
}
