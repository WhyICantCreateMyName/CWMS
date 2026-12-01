import Table from "@/components/core/user/Table";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Tài khoản",
    description: "Quản lý tài khoản trong hệ thống.",
}

export default function page() {
    return (
        <Table />
    );
}
