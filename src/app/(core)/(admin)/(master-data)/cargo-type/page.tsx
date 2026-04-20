import Table from "@/components/core/cargo-type/Table";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Loại hàng",
    description: "Quản lý loại hàng hóa trong hệ thống.",
}

export default function page() {
    return (
        <Table />
    );
}