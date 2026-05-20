import PortalInvoicesList from "@/components/core/customer-portal/invoice";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Danh sách hóa đơn chưa thanh toán | CWMS Portal",
    description: "Cổng tra cứu và thực hiện thanh toán gộp hóa đơn dịch vụ điện tử cho khách hàng tại Cảng CWMS",
};

export default function PortalInvoicesPage() {
    return <PortalInvoicesList />;
}
