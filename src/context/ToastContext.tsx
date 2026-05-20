"use client";

import Alert from "@/components/ui/alert/Alert";
import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";

type ToastOptions = {
    title: string;
    message: string;
    duration?: number;
    showLink?: boolean;
    linkHref?: string;
    linkText?: string;
    variant?: "success" | "error" | "warning" | "info";
    disableClickToClose?: boolean;
}

type ToastItem = ToastOptions & {
    id: number;
}

let globalShowToast: ((params: ToastOptions) => void) | null = null;


export const Toast = {
    show(options: ToastOptions) {
        if (globalShowToast) {
            globalShowToast({ duration: options.duration ?? 4000, ...options });
        }
        else {
            console.warn("Toast context is not initialized yet.");
        }
    }
}

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    const showToast = useCallback((options: ToastOptions) => {
        const id = Date.now();
        const newToast: ToastItem = { ...options, id };
        setToasts((prev) => [...prev, newToast]);

        if (newToast.duration && newToast.duration > 0) {
            setTimeout(() => {
                setToasts((prev) => prev.filter((t) => t.id !== id));
            }, newToast.duration);
        }
    }, []);

    useEffect(() => {
        globalShowToast = showToast;
        return () => {
            globalShowToast = null;
        };
    }, [showToast]);

    const handleClose = (id: number) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }

    return (
        <>
            {children}
            <div className={"fixed top-6 right-6 z-[9999999] flex flex-col gap-3 pointer-events-none"}>
                {toasts.map((toast) => {
                    const content = (
                        <div
                            key={toast.id}
                            onClick={() => !toast.disableClickToClose && handleClose(toast.id)}
                            className="group rounded-lg w-80 flex gap-4 cursor-pointer transition-all duration-300 hover:-translate-y-1 pointer-events-auto"
                        >
                            <Alert
                                variant={toast.variant ?? "success"}
                                title={toast.title}
                                message={toast.message}
                                showLink={false}
                                onClose={() => handleClose(toast.id)}
                            />
                        </div>
                    );

                    if (toast.linkHref) {
                        return (
                            <Link key={toast.id} href={toast.linkHref} className="block pointer-events-auto">
                                {content}
                            </Link>
                        );
                    }

                    return content;
                })}
            </div>
        </>
    )
}

{

}