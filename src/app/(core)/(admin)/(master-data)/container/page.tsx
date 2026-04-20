import ComponentCard from "@/components/common/ComponentCard";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Table from "@/components/core/container/Table";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Container",
    description: "Quản lý container trong hệ thống.",
}

export default function page() {
    return (
        <Table />
    );
}
