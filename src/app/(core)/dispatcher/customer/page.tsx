import Table from "@/components/core/customer/Table";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Khách hàng",
    description: "Quản lý khách hàng trong hệ thống.",
}

export default function page() {
    return (
        <Table />
    );
}
