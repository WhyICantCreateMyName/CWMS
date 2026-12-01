import type { Metadata } from "next";
import RevenueDashboard from "@/components/core/revenue/RevenueDashboard";

export const metadata: Metadata = {
  title: "Báo cáo doanh thu | CWMS",
  description: "Trang thống kê doanh thu và báo cáo tài chính chi tiết dịch vụ cảng biển",
};

export default function RevenueStatisticsPage() {
  return <RevenueDashboard />;
}
