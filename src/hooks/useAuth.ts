"use client";

import { AuthApi } from "@/services";
import { useEffect } from "react";
import useSWR from "swr";
import useSWRMutation from "swr/mutation";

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
            const res = await AuthApi.login(arg.username, arg.password);
            mutate();
            return res;
        }
    )
    const { trigger: Logout, isMutating: isLoggingOut } = useSWRMutation(
        "Logout",
        async (_key: string) => {
            const res = await AuthApi.logout();
            mutate(null, false);
            return res;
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