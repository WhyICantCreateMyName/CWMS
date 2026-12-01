import { Suspense } from "react";
import AuthorizeView from "@/components/core/customer-portal/authorize";
import { Metadata } from "next";
import { LoadingSpinner } from "@/context/LoadingContext";

export const metadata: Metadata = {
    title: "Ủy Quyền Tài Xế | Cảng Hải Phòng",
    description: "Trang khai báo thông tin tài xế bên thứ ba được ủy quyền vận chuyển container tại Cảng Hải Phòng",
};

export default function AuthorizePage() {
    return (
        <Suspense fallback={<LoadingSpinner message="Đang tải..." />}>
            <AuthorizeView />
        </Suspense>
    );
}
