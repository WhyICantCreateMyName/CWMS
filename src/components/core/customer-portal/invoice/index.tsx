"use client";

import { useAuthContext } from "@/context/AuthContext";
import usePortalInvoices from "@/hooks/usePortalInvoices";
import { RotateCw, Receipt, CheckCircle, CreditCard } from "lucide-react";
import React from "react";

interface PortalInvoice {
    invoiceId: string;
    invoiceNumber: string;
    issueDate: string;
    dueDate: string;
    subtotal: number;
    vatRate: number;
    vatAmount: number;
    totalAmount: number;
    status: string;
}

export default function PortalInvoicesList() {
    const { user, isLoading: isAuthLoading } = useAuthContext();
    const {
        invoices,
        isLoading,
        selectedIds,
        setSelectedIds,
        handleToggleSelect,
        handleToggleSelectAll,
        totalSubtotal,
        totalVat,
        totalGrandAmount,
        isSubmitting,
        handleGroupPayment,
        mutate,
    } = usePortalInvoices(user);

    // Định dạng tiền tệ
    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
        }).format(val);
    };

    // Hàm chuyển dịch trạng thái sang tiếng Việt
    const getStatusLabel = (status: string) => {
        switch (status?.toUpperCase()) {
            case "UNPAID":
                return "Chưa thanh toán";
            case "DRAFT":
                return "Bản nháp";
            case "PAID":
                return "Đã thanh toán";
            default:
                return "Chưa rõ";
        }
    };

    if (isAuthLoading || isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-10 h-10 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Đang tải danh sách hóa đơn...</p>
                </div>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="p-6 text-center">
                <div className="max-w-md mx-auto p-8 bg-white border rounded-2xl dark:bg-gray-dark dark:border-gray-800 shadow-sm">
                    <p className="text-red-500 font-medium mb-4">Vui lòng đăng nhập Cổng khách hàng để truy cập trang này.</p>
                    <a href="/portal-login" className="inline-block px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium">
                        Đi tới trang Đăng nhập
                    </a>
                </div>
            </div>
        );
    }

    if (user.role?.roleName !== "Customer") {
        return (
            <div className="p-6 text-center">
                <div className="max-w-md mx-auto p-8 bg-white border rounded-2xl dark:bg-gray-dark dark:border-gray-800 shadow-sm">
                    <p className="text-amber-500 font-medium mb-4">Quyền truy cập bị hạn chế. Trang này chỉ dành riêng cho Khách hàng doanh nghiệp.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {/* Header section */}
            <div className="flex flex-col gap-3 md:flex-row md:justify-between md:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 dark:text-white/95 flex items-center gap-2">
                        <Receipt className="w-7 h-7 text-blue-600" />
                        Hóa đơn chưa thanh toán
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        Quản lý và thực hiện thanh toán trực tuyến cho các hóa đơn dịch vụ của <span className="font-bold text-blue-600 dark:text-blue-400">{user.fullName}</span>
                    </p>
                </div>
                <button
                    onClick={mutate}
                    className="self-end md:self-auto inline-flex items-center justify-center p-2.5 border border-gray-200 dark:border-gray-800 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 active:bg-gray-100 transition-all shadow-sm"
                >
                    <RotateCw className="w-5 h-5" />
                </button>
            </div>

            {/* Invoices List */}
            {invoices.length === 0 ? (
                <div className="p-16 text-center bg-white border border-gray-100 rounded-3xl dark:border-gray-800 dark:bg-gray-dark shadow-sm">
                    <div className="inline-flex items-center justify-center w-16 h-16 mb-4 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400">
                        <CheckCircle className="w-9 h-9" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-1.5">Tuyệt vời! Không có hóa đơn chưa thanh toán</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Tất cả các hóa đơn dịch vụ của quý khách đã được thanh toán hoàn tất.</p>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Table View */}
                    <div className="overflow-hidden bg-white border border-slate-100 rounded-[24px] dark:border-gray-800 dark:bg-gray-dark shadow-sm">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-100 dark:border-gray-800 bg-slate-50/70 dark:bg-white/2">
                                        <th className="p-4 w-12 text-center">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.length === invoices.length && invoices.length > 0}
                                                onChange={handleToggleSelectAll}
                                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                                            />
                                        </th>
                                        <th className="p-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Mã hóa đơn</th>
                                        <th className="p-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Ngày phát hành</th>
                                        <th className="p-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Hạn thanh toán</th>
                                        <th className="p-4 text-sm font-semibold text-gray-700 dark:text-gray-300 text-right">Tiền trước thuế</th>
                                        <th className="p-4 text-sm font-semibold text-gray-700 dark:text-gray-300 text-right">Thuế giá trị gia tăng (8%)</th>
                                        <th className="p-4 text-sm font-semibold text-gray-700 dark:text-gray-300 text-right">Tổng cộng tiền</th>
                                        <th className="p-4 text-sm font-semibold text-gray-700 dark:text-gray-300 text-center">Trạng thái</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {invoices.map((invoice: PortalInvoice) => {
                                        const isSelected = selectedIds.includes(invoice.invoiceId);
                                        return (
                                            <tr
                                                key={invoice.invoiceId}
                                                className={`border-b border-slate-50 dark:border-gray-800 hover:bg-slate-50/50 dark:hover:bg-white/2 transition-colors cursor-pointer ${isSelected ? "bg-blue-50/30 dark:bg-blue-900/10" : ""
                                                    }`}
                                                onClick={() => handleToggleSelect(invoice.invoiceId)}
                                            >
                                                <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => handleToggleSelect(invoice.invoiceId)}
                                                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                                                    />
                                                </td>
                                                <td className="p-4 text-sm font-bold text-gray-800 dark:text-white">
                                                    {invoice.invoiceNumber}
                                                </td>
                                                <td className="p-4 text-sm text-gray-500 dark:text-gray-400">
                                                    {new Date(invoice.issueDate).toLocaleDateString("vi-VN")}
                                                </td>
                                                <td className="p-4 text-sm text-gray-500 dark:text-gray-400">
                                                    {new Date(invoice.dueDate).toLocaleDateString("vi-VN")}
                                                </td>
                                                <td className="p-4 text-sm text-gray-600 dark:text-gray-300 text-right font-medium">
                                                    {formatCurrency(invoice.subtotal)}
                                                </td>
                                                <td className="p-4 text-sm text-gray-600 dark:text-gray-300 text-right font-medium">
                                                    {formatCurrency(invoice.vatAmount)}
                                                </td>
                                                <td className="p-4 text-sm text-blue-600 dark:text-blue-400 text-right font-bold">
                                                    {formatCurrency(invoice.totalAmount)}
                                                </td>
                                                <td className="p-4 text-center">
                                                    <span
                                                        className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${invoice.status === "UNPAID"
                                                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400"
                                                            : "bg-slate-100 text-slate-800 dark:bg-gray-800 dark:text-gray-400"
                                                            }`}
                                                    >
                                                        {getStatusLabel(invoice.status)}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Bottom Sticky Payment Bar */}
                    <div className="sticky bottom-6 bg-white border border-gray-100 dark:border-gray-800 dark:bg-gray-dark p-5 rounded-2xl shadow-theme-lg flex flex-col xl:flex-row gap-5 items-center justify-between transition-all duration-300">
                        <div className="grid grid-cols-2 sm:flex sm:flex-row gap-6 text-center sm:text-left w-full xl:w-auto">
                            <div>
                                <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wider font-semibold">Đang chọn</p>
                                <p className="text-lg font-bold text-gray-800 dark:text-white mt-1">
                                    <span className="text-blue-600 dark:text-blue-400">{selectedIds.length}</span> / {invoices.length} HĐ
                                </p>
                            </div>
                            <div className="hidden sm:block h-10 w-px bg-gray-100 dark:bg-gray-800 self-center"></div>
                            <div>
                                <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wider font-semibold">Tiền trước thuế</p>
                                <p className="text-lg font-bold text-gray-700 dark:text-gray-300 mt-1">
                                    {formatCurrency(totalSubtotal)}
                                </p>
                            </div>
                            <div className="hidden sm:block h-10 w-px bg-gray-100 dark:bg-gray-800 self-center"></div>
                            <div>
                                <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wider font-semibold">Thuế VAT (8%)</p>
                                <p className="text-lg font-bold text-gray-700 dark:text-gray-300 mt-1">
                                    {formatCurrency(totalVat)}
                                </p>
                            </div>
                            <div className="hidden sm:block h-10 w-px bg-gray-100 dark:bg-gray-800 self-center"></div>
                            <div>
                                <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wider font-semibold">Tổng thanh toán</p>
                                <p className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-0.5">
                                    {formatCurrency(totalGrandAmount)}
                                </p>
                            </div>
                        </div>

                        <div className="w-full md:w-auto flex flex-col sm:flex-row gap-3">
                            <button
                                onClick={() => setSelectedIds([])}
                                disabled={selectedIds.length === 0 || isSubmitting}
                                className="px-5 py-3 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-white/5 active:bg-gray-100 disabled:opacity-50 transition-all text-center"
                            >
                                Bỏ chọn tất cả
                            </button>
                            <button
                                onClick={() => { handleGroupPayment(); setSelectedIds([]); }}
                                disabled={selectedIds.length === 0 || isSubmitting}
                                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-8 py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-blue-300 dark:disabled:bg-blue-900/30 text-white rounded-xl text-sm font-bold shadow-md hover:shadow-lg disabled:shadow-none active:scale-[0.98] transition-all"
                            >
                                {isSubmitting ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white rounded-full border-t-transparent animate-spin"></div>
                                        Đang khởi tạo giao dịch...
                                    </>
                                ) : (
                                    <>
                                        Thanh toán qua VNPay
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
