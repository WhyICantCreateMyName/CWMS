"use client";
import React, { useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import { Toast } from "@/context/ToastContext";
import { Loader2, Receipt, Container } from "lucide-react";
import { useBillingPreview, useInvoice } from "@/hooks/useInvoice";

interface BillingPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    ledgerId: string | null;
}

const BillingPreviewModal: React.FC<BillingPreviewModalProps> = ({ isOpen, onClose, ledgerId }) => {
    const { data: previewData, isLoading: loading, error: previewError } = useBillingPreview(isOpen ? ledgerId : null);
    const { createInvoice, isCreatingInvoice: submitting } = useInvoice();

    useEffect(() => {
        if (previewError) {
            Toast.show({
                variant: "error",
                title: "Lỗi",
                message: "Không thể lấy dữ liệu tính toán công nợ."
            });
            onClose();
        }
    }, [previewError, onClose]);

    const handleSettle = async () => {
        if (!previewData) return;

            const status = await createInvoice({
                contractId: previewData.contractId,
                periodStart: previewData.periodStart,
                periodEnd: previewData.periodEnd,
                vatRate: 8,
                lines: previewData.lines.map((l) => ({
                    ledgerId: previewData.ledgerId,
                    isoCode: previewData.isoCode,
                    chargeType: l.type,
                    description: l.name,
                    quantity: l.quantity
                }))
            });

            if (status === 200 || status === 201) {
                onClose();
            }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose}>
            {loading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <Loader2 className="animate-spin text-brand-500" size={40} />
                    <p className="text-gray-500">Đang tính toán công nợ...</p>
                </div>
            ) : previewData ? (
                <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-800">
                        <div className="flex items-center gap-3">
                            <Container className="text-gray-400" size={20} />
                            <div>
                                <p className="text-[10px] text-gray-400 uppercase font-bold">Số Container</p>
                                <p className="text-sm font-bold text-gray-800 dark:text-white">{previewData.isoCode}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <Receipt className="text-gray-400" size={20} />
                            <div>
                                <p className="text-[10px] text-gray-400 uppercase font-bold">Khách hàng</p>
                                <p className="text-sm font-bold text-gray-800 dark:text-white truncate">{previewData.customerName || "N/A"}</p>
                            </div>
                        </div>
                    </div>

                    <div className="overflow-hidden border border-gray-100 dark:border-gray-800 rounded-2xl">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800">
                                <tr>
                                    <th className="px-4 py-3 text-[11px] font-bold text-gray-400 uppercase">Hạng mục chi phí</th>
                                    <th className="px-4 py-3 text-[11px] font-bold text-gray-400 uppercase text-center">Số lượng</th>
                                    <th className="px-4 py-3 text-[11px] font-bold text-gray-400 uppercase text-right">Đơn giá</th>
                                    <th className="px-4 py-3 text-[11px] font-bold text-gray-400 uppercase text-right">Thành tiền</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {previewData.lines.map((line, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                                        <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 font-medium">{line.name}</td>
                                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 text-center font-bold">
                                            {line.quantity} {line.type.includes("Storage") ? "ngày" : line.type.includes("Power") ? "giờ" : "lần"}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 text-right">
                                            {line.unitPrice.toLocaleString()}đ
                                        </td>
                                        <td className="px-4 py-3 text-sm font-bold text-gray-900 dark:text-white text-right">
                                            {line.total.toLocaleString()}đ
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className="bg-brand-50/30 dark:bg-brand-500/5 font-bold">
                                <tr>
                                    <td colSpan={3} className="px-4 py-4 text-sm text-brand-600 dark:text-brand-400 uppercase tracking-wider text-right">Tổng cộng (chưa VAT)</td>
                                    <td className="px-4 py-4 text-lg text-brand-600 dark:text-brand-400 text-right">
                                        {previewData.subtotal.toLocaleString()}đ
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    <div className="flex gap-3 justify-end pt-2">
                        <button
                            onClick={onClose}
                            className="px-5 py-2.5 text-sm font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
                        >
                            Đóng
                        </button>
                        <button
                            onClick={handleSettle}
                            disabled={submitting}
                            className="flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl transition-all shadow-lg shadow-brand-500/20 disabled:opacity-50"
                        >
                            {submitting ? <Loader2 className="animate-spin" size={18} /> : <Receipt size={18} />}
                            Xác nhận Chốt nợ
                        </button>
                    </div>
                </div>
            ) : null}
        </Modal>
    );
};

export default BillingPreviewModal;
