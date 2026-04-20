"use client";

import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { Toast } from "@/context/ToastContext";
import useAuth from "@/hooks/useAuth";
import { ChevronLeftIcon, EyeCloseIcon, EyeIcon } from "@/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

export default function SignInForm() {
    const router = useRouter();

    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState<{
        username: string;
        password: string;
    }>({
        username: "",
        password: "",
    });
    const { Login, isLoggingIn, mutate } = useAuth();
    const [isRedirecting, setIsRedirecting] = useState(false);

    const handleFormDataChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    }



    const handleLoginSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const result = await Login({ username: formData.username, password: formData.password });
        if (result?.status === 200) {
            const roleName: string = result.data?.user?.role?.roleName ?? "";

            if (roleName === "Admin" || roleName === "Dispatcher") {
                setIsRedirecting(true);
                await mutate();
                router.push(roleName === "Admin" ? "/" : "/dispatcher");
            } else {
                Toast.show({
                    title: "Không có quyền truy cập",
                    message: "Tài khoản không có quyền đăng nhập vào hệ thống!",
                    variant: "error",
                });
            }
        } else {
            Toast.show({
                title: "Đăng nhập thất bại",
                message: "Tên đăng nhập hoặc mật khẩu không chính xác!",
                variant: "error",
            });
        }
    }

    return (
        <div className="flex flex-col flex-1 lg:w-1/2 w-full">
            <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
                <div>
                    <div className="mb-5 sm:mb-8">
                        <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
                            Đăng nhập
                        </h1>
                    </div>
                    <form className="space-y-6" onSubmit={handleLoginSubmit}>
                        <div>
                            <Label>
                                Tài khoản <span className="text-error-500">*</span>{" "}
                            </Label>
                            <Input placeholder="Nhập tài khoản" type="text" onChange={handleFormDataChange} name="username" />
                        </div>
                        <div>
                            <Label>
                                Mật khẩu <span className="text-error-500">*</span>{" "}
                            </Label>
                            <div className="relative">
                                <Input
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Nhập mật khẩu"
                                    onChange={handleFormDataChange}
                                    name="password"
                                />
                                <span
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2"
                                >
                                    {showPassword ? (
                                        <EyeIcon className="fill-gray-500 dark:fill-gray-400" />
                                    ) : (
                                        <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400" />
                                    )}
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">

                            </div>
                            <Link
                                href="/reset-password"
                                className="text-sm text-brand-500 hover:text-brand-600 dark:text-brand-400"
                            >
                                Quên mật khẩu?
                            </Link>
                        </div>
                        <div>
                            <Button type="submit" className="w-full" size="sm" disabled={isLoggingIn || isRedirecting}>
                                {isRedirecting ? "Đang chuyển hướng..." : isLoggingIn ? "Đang đăng nhập..." : "Đăng nhập"}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
