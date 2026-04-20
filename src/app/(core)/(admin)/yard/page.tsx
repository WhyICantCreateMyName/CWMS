
import Table from "@/components/core/yard/Table";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Kho bãi",
    description: "Quản lý kho bãi trong hệ thống.",
}

export default function page() {
    return (
        <Table />
    );
}