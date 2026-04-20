import Table from "@/components/core/vehicle/Table";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Phương tiện",
    description: "Quản lý phương tiện trong hệ thống.",
}

export default function page() {
    return (
        <Table />
    );
}
