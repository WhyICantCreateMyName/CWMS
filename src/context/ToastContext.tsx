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
    actionText?: string;
    onActionClick?: () => void;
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
                            onClick={() => !toast.disableClickToClose && !toast.onActionClick && handleClose(toast.id)}
                            className="group rounded-lg w-80 flex flex-col gap-2 cursor-pointer transition-all duration-300 hover:-translate-y-1 pointer-events-auto bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-lg overflow-hidden"
                        >
                            <Alert
                                variant={toast.variant ?? "success"}
                                title={toast.title}
                                message={toast.message}
                                showLink={false}
                                onClose={() => handleClose(toast.id)}
                            />
                            {toast.onActionClick && (
                                <div className="px-4 pb-3 flex justify-end gap-2 bg-gray-50/50 dark:bg-gray-850/50 border-t border-gray-100 dark:border-gray-800/60 pt-2 pointer-events-auto">
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleClose(toast.id);
                                        }}
                                        className="px-2.5 py-1 text-xs font-semibold text-gray-500 hover:text-gray-700 bg-white border border-gray-200 rounded transition-colors"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            toast.onActionClick?.();
                                            handleClose(toast.id);
                                        }}
                                        className="px-2.5 py-1 text-xs font-semibold text-white bg-warning-500 hover:bg-warning-600 rounded transition-colors"
                                    >
                                        {toast.actionText || "Xác nhận"}
                                    </button>
                                </div>
                            )}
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