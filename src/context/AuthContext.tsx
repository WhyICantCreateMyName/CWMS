"use client";

import { createContext, useContext } from "react";
import { UserInterface } from "@/types";
import useAuth from "@/hooks/useAuth";
import { AxiosResponse } from "axios";

interface AuthContextType {
    user: UserInterface.User | null | undefined;
    error: any;
    isLoading: boolean;
    Login: (data: { username: string; password: string }) => Promise<AxiosResponse<any, any>>;
    Logout: () => Promise<any>;
    mutate: () => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuthContext = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuthContext must be used within an AuthProvider");
    }
    return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const auth = useAuth();
    return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
};