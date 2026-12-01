
import BlockComponent from "@/components/core/block";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Block",
    description: "Quản lý Block.",
}

export default async function page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return (
        <BlockComponent id={id} />
    );
}