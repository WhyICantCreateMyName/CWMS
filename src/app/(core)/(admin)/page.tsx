import type { Metadata } from "next";
import BlockOccupancyDashboard from "@/components/core/ecommerce/BlockOccupancyDashboard";

export const metadata: Metadata = {
  title: "Dashboard | CWMS - Container & Warehouse Management System",
  description: "Thống kê tỷ lệ lấp đầy TEU theo block trong hệ thống quản lý bãi container",
};

export default function DashboardPage() {
  return (
    <div className="grid grid-cols-12 gap-4 md:gap-6">
      <div className="col-span-12">
        <BlockOccupancyDashboard />
      </div>
    </div>
  );
}
