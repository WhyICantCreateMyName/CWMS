import PortalHomeView from "@/components/core/customer-portal/home";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Cổng thông tin Khách hàng | Cảng Hải Phòng",
    description: "Cổng tra cứu hóa đơn dịch vụ điện tử chính thức dành cho Khách hàng doanh nghiệp tại Cảng Hải Phòng",
};

export default function PortalHomePage() {
    return <PortalHomeView />;
}
