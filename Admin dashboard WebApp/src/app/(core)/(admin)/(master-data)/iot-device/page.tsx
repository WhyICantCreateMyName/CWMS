import Table from "@/components/core/iot-device/Table";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Quản lý thiết bị IoT",
    description: "Quản lý và điều khiển các thiết bị cảm biến môi trường.",
}

export default function page() {
    return (
        <Table />
    );
}
