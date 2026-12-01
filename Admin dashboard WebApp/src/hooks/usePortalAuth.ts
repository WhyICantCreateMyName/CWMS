"use client";

import { PortalApi } from "@/services";
import useSWRMutation from "swr/mutation";
import { useAuthContext } from "@/context/AuthContext";
import { Toast } from "@/context/ToastContext";

export default function usePortalAuth() {
    const { mutate } = useAuthContext();

    // 1. Mutation gửi OTP
    const { trigger: sendOtp, isMutating: isSendingOtp } = useSWRMutation(
        "portal/send-otp",
        async (_key: string, { arg }: { arg: { email: string } }) => {
            try {
                const res = await PortalApi.sendOtp(arg.email);
                if (res.status === 200) {
                    Toast.show({
                        title: "Đã gửi mã OTP",
                        message: res.data?.message || "Mã xác thực đã được gửi về email của quý khách.",
                        variant: "success",
                    });
                    return true;
                } else {
                    Toast.show({
                        title: "Lỗi gửi mã OTP",
                        message: res.data?.message || "Không thể gửi OTP. Vui lòng kiểm tra lại email.",
                        variant: "error",
                    });
                    return false;
                }
            } catch (error: any) {
                Toast.show({
                    title: "Lỗi kết nối",
                    message: error?.response?.data?.message || "Lỗi hệ thống khi gửi mã OTP.",
                    variant: "error",
                });
                return false;
            }
        }
    );

    // 2. Mutation xác thực OTP
    const { trigger: verifyOtp, isMutating: isVerifyingOtp } = useSWRMutation(
        "portal/verify-otp",
        async (_key: string, { arg }: { arg: { email: string; otp: string } }) => {
            try {
                const res = await PortalApi.verifyOtp(arg.email, arg.otp);
                if (res.status === 200) {
                    Toast.show({
                        title: "Đăng nhập thành công",
                        message: "Chào mừng quý khách quay lại Cổng thông tin khách hàng!",
                        variant: "success",
                    });
                    // Kích hoạt revalidate JWT Token trong context để cập nhật header
                    await mutate();
                    return true;
                } else {
                    Toast.show({
                        title: "Lỗi xác thực",
                        message: res.data?.message || "Mã xác thực không chính xác hoặc đã hết hạn.",
                        variant: "error",
                    });
                    return false;
                }
            } catch (error: any) {
                Toast.show({
                    title: "Lỗi xác thực",
                    message: error?.response?.data?.message || "Mã xác thực nhập vào không đúng hoặc đã hết hạn.",
                    variant: "error",
                });
                return false;
            }
        }
    );

    return {
        sendOtp,
        isSendingOtp,
        verifyOtp,
        isVerifyingOtp,
    };
}
