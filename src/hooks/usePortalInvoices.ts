"use client";

import { PortalApi } from "@/services";
import { useState } from "react";
import useSWR from "swr";
import useSWRMutation from "swr/mutation";
import { Toast } from "@/context/ToastContext";

export default function usePortalInvoices(user: any) {
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    // 1. Tải danh sách hóa đơn chưa thanh toán sử dụng SWR để tự động lưu đệm và đồng bộ
    const { data: invoices = [], isLoading, error, mutate } = useSWR(
        user ? "portal/unpaid-invoices" : null,
        async () => {
            try {
                const res = await PortalApi.getUnpaidInvoices();
                return res.status === 200 ? res.data || [] : [];
            } catch (err: any) {
                Toast.show({
                    title: "Lỗi tải hóa đơn",
                    message: err?.response?.data?.message || "Không thể lấy danh sách hóa đơn từ hệ thống.",
                    variant: "error",
                });
                return [];
            }
        },
        {
            revalidateOnFocus: true,
            dedupingInterval: 5000,
        }
    );

    const handleToggleSelect = (id: string) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleToggleSelectAll = () => {
        if (selectedIds.length === invoices.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(invoices.map((i: any) => i.invoiceId));
        }
    };

    const selectedInvoices = invoices.filter((i: any) => selectedIds.includes(i.invoiceId));
    const totalSubtotal = selectedInvoices.reduce((acc: number, i: any) => acc + (i.subtotal || 0), 0);
    const totalVat = selectedInvoices.reduce((acc: number, i: any) => acc + (i.vatAmount || 0), 0);
    const totalGrandAmount = selectedInvoices.reduce((acc: number, i: any) => acc + (i.totalAmount || 0), 0);
    const { trigger: triggerGroupPayment, isMutating: isSubmitting } = useSWRMutation(
        "portal/group-payment",
        async () => {
            if (selectedIds.length === 0) {
                Toast.show({
                    title: "Chưa chọn hóa đơn",
                    message: "Vui lòng tích chọn ít nhất 1 hóa đơn để thanh toán.",
                    variant: "warning",
                });
                return false;
            }

            try {
                const res = await PortalApi.createGroupPaymentUrl(selectedIds);

                if (res.status === 200 && res.data?.paymentUrl) {
                    Toast.show({
                        title: "Đã tạo link thanh toán",
                        message: "Đang chuyển hướng quý khách tới cổng thanh toán VNPay...",
                        variant: "success",
                    });

                    const win = window.open(res.data.paymentUrl, "_blank");
                    if (win) {
                        win.focus();
                    } else {
                        window.location.href = res.data.paymentUrl;
                    }
                    return true;
                } else {
                    Toast.show({
                        title: "Lỗi thanh toán",
                        message: res.data?.message || "Không thể tạo liên kết thanh toán.",
                        variant: "error",
                    });
                    return false;
                }
            } catch (err: any) {
                Toast.show({
                    title: "Lỗi kết nối",
                    message: err?.response?.data?.message || "Lỗi hệ thống khi khởi tạo thanh toán.",
                    variant: "error",
                });
                return false;
            }
        }
    );

    return {
        invoices,
        isLoading,
        error,
        selectedIds,
        setSelectedIds,
        handleToggleSelect,
        handleToggleSelectAll,
        totalSubtotal,
        totalVat,
        totalGrandAmount,
        isSubmitting,
        handleGroupPayment: triggerGroupPayment,
        mutate,
    };
}
