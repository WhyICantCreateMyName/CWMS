"use client";

import { AuthApi } from "@/services";
import { useEffect } from "react";
import useSWR from "swr";
import useSWRMutation from "swr/mutation";
import { useRouter } from "next/navigation";
import { Toast } from "@/context/ToastContext";
import constants from "@/constants";

export default function useAuth() {
    const { data: user, isLoading, error, mutate } = useSWR('userData',
        async () => {
            try {
                const result = await AuthApi.getInfo();
                return result.status === 200 ? result.data : null;
            }
            catch (error: any) {
                if (error?.response?.status === 401 || error?.response?.status === 403) {
                    mutate(null, false);
                }
                throw error;
            }
        },
        {
            revalidateOnFocus: true,
            refreshInterval: 300000,
            dedupingInterval: 10000,
        }
    );

    const router = useRouter();

    const { trigger: Login, isMutating: isLoggingIn } = useSWRMutation(
        "Login",
        async (
            _key: string,
            { arg }: {
                arg: {
                    username: string;
                    password: string;
                }
            }
        ) => {
            const result = await AuthApi.login(arg.username, arg.password);

            if (result?.status === 200) {
                const roleName: string = result.data?.user?.role?.roleName ?? "";
                if (roleName === "Admin" || roleName === "Dispatcher") {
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
                    message: result.data?.message || "Tên đăng nhập hoặc mật khẩu không chính xác!",
                    variant: "error",
                });
            }
            return result;
        }
    )
    const { trigger: Logout, isMutating: isLoggingOut } = useSWRMutation(
        "Logout",
        async (_key: string) => {
            try {
                const res = await AuthApi.logout();
                return res;
            } catch (error) {
                console.error("Logout API error:", error);
            } finally {
                mutate(null, false);
                router.push(constants.routes.signIn);
            }
        }
    )


    useEffect(() => {
        if (error?.response?.status === 401 || error?.response?.status === 403) {
            mutate(null, false);
        }
    }, [error, mutate]);


    return {
        Login,
        isLoggingIn,
        Logout,
        isLoggingOut,
        user,
        isLoading,
        error,
        mutate
    }
}