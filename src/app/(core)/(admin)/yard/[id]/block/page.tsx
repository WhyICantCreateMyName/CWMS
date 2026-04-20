
import BlockComponent from "@/components/core/block";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Block",
    description: "Quản lý Block.",
}

export default function page({ params }: { params: { id: string } }) {
    return (
        <BlockComponent id={params.id} />
    );
}