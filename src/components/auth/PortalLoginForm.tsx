"use client";

import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { Toast } from "@/context/ToastContext";
import usePortalAuth from "@/hooks/usePortalAuth";
import { User } from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useState, useEffect, useRef } from "react";

export default function PortalLoginForm() {
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [step, setStep] = useState<1 | 2>(1);
    const [timer, setTimer] = useState(0);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    const { sendOtp, isSendingOtp, verifyOtp, isVerifyingOtp } = usePortalAuth();
    const router = useRouter();

    useEffect(() => {
        if (timer > 0) {
            timerRef.current = setTimeout(() => setTimer((t) => t - 1), 1000);
        } else if (timerRef.current) {
            clearTimeout(timerRef.current);
        }
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, [timer]);

    const handleSendOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) {
            Toast.show({
                title: "Thiếu thông tin",
                message: "Vui lòng nhập email doanh nghiệp của bạn.",
                variant: "warning",
            });
            return;
        }

        const success = await sendOtp({ email });
        if (success) {
            setStep(2);
            setTimer(60); // Đợi 60s để gửi lại
        }
    };

    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!otp || otp.length !== 6) {
            Toast.show({
                title: "Mã OTP không hợp lệ",
                message: "Vui lòng nhập đầy đủ mã xác thực 6 chữ số.",
                variant: "warning",
            });
            return;
        }

        const success = await verifyOtp({ email, otp });
        if (success) {
            router.push("/");
        }
    };

    return (
        <div className="flex flex-col flex-1 lg:w-1/2 w-full">
            <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
                <div className="p-8 bg-white border border-gray-100 rounded-2xl shadow-theme-lg dark:border-gray-800 dark:bg-gray-dark">
                    <div className="mb-6 sm:mb-8 text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 mb-4 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 19v-8.93a2 2 0 01.89-1.664l8-5.333a2 2 0 012.22 0l8 5.333A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-2.25-1.5a2 2 0 00-2.22 0l-2.25 1.5" />
                            </svg>
                        </div>
                        <h1 className="mb-2 font-bold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
                            CỔNG THÔNG TIN KHÁCH HÀNG
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Truy cập tức thì để xem và thanh toán hóa đơn điện tử
                        </p>
                    </div>

                    {step === 1 ? (
                        <form className="space-y-6" onSubmit={handleSendOtp}>
                            <div>
                                <Label>
                                    Email doanh nghiệp đăng ký <span className="text-error-500">*</span>
                                </Label>
                                <div className="relative mt-1.5">
                                    <Input
                                        placeholder="Email...."
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        name="email"
                                        className="pl-11"
                                        required
                                    />
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                </div>
                            </div>
                            <div>
                                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-medium" size="md" disabled={isSendingOtp}>
                                    {isSendingOtp ? "Đang gửi yêu cầu..." : "Nhận mã OTP"}
                                </Button>
                            </div>
                        </form>
                    ) : (
                        <form className="space-y-6" onSubmit={handleVerifyOtp}>
                            <div>
                                <div className="flex justify-between items-center mb-1.5">
                                    <Label>
                                        Nhập mã xác thực OTP <span className="text-error-500">*</span>
                                    </Label>
                                    <button
                                        type="button"
                                        onClick={() => setStep(1)}
                                        className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 font-medium"
                                    >
                                        Thay đổi email
                                    </button>
                                </div>
                                <p className="text-xs text-gray-500 mb-3">
                                    Mã OTP gồm 6 chữ số đã được gửi tới hòm thư <span className="font-semibold text-gray-700 dark:text-gray-300">{email}</span>
                                </p>
                                <div className="relative">
                                    <Input
                                        placeholder="Nhập 6 chữ số OTP"
                                        type="text"
                                        maxLength={6}
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                                        name="otp"
                                        className="text-center tracking-[1em] font-mono text-xl pl-8"
                                        required
                                    />
                                </div>
                            </div>
                            <div>
                                <Button type="submit" className="w-full bg-green-600 hover:bg-green-700 active:bg-green-800 text-white font-medium" size="md" disabled={isVerifyingOtp}>
                                    {isVerifyingOtp ? "Đang xác thực..." : "Xác nhận Đăng nhập"}
                                </Button>
                            </div>
                            <div className="text-center">
                                {timer > 0 ? (
                                    <span className="text-xs text-gray-400">
                                        Gửi lại mã xác thực sau <span className="font-bold text-gray-600 dark:text-gray-300">{timer}</span> giây
                                    </span>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleSendOtp}
                                        disabled={isSendingOtp}
                                        className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 font-bold hover:underline"
                                    >
                                        Gửi lại mã xác thực OTP
                                    </button>
                                )}
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
