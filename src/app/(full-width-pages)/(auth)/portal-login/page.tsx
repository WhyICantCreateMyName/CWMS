import PortalLoginForm from "@/components/auth/PortalLoginForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cổng thanh toán Khách hàng | CWMS Port System",
  description: "Cổng đăng nhập xác thực OTP thanh toán hóa đơn điện tử cho khách hàng tại cảng CWMS",
};

export default function PortalLoginPage() {
  return <PortalLoginForm />;
}
