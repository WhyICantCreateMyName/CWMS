import { InvoiceApi } from "@/services";
import { InvoiceInterface, PaginationResponse, QueryParams } from "@/types";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";
import { Toast } from "@/context/ToastContext";

export const useInvoices = (params: InvoiceInterface.InvoiceQueryParams) => {
    return useSWR(
        ["invoices", params],
        async () => {
            const result = await InvoiceApi.getInvoices(params);
            return result.status === 200
                ? result.data as PaginationResponse<InvoiceInterface.Invoice>
                : { data: [], limit: 0, page: 1, total: 0 };
        },
        {
            dedupingInterval: 10000,
            revalidateOnFocus: false,
        }
    );
};

export const useInvoiceDetail = (invoiceId: string) => {
    return useSWR(
        ["invoiceDetail", invoiceId],
        async () => {
            const result = await InvoiceApi.getInvoiceById(invoiceId);
            return result.status === 200
                ? result.data as InvoiceInterface.Invoice
                : null;
        }
    );
};

export const useInvoice = () => {
    const { trigger: createInvoice, isMutating: isCreatingInvoice, error: createError } = useSWRMutation(
        "createInvoice",
        async (_key: string, { arg }: { arg: InvoiceInterface.CreateInvoice }) => {
            const result = await InvoiceApi.createInvoice(arg);
            if (result.status === 200 || result.status === 201) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã tạo hóa đơn!", variant: "success" });
                mutate((key: any) => Array.isArray(key) && key[0] === "invoices", undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi tạo hóa đơn!", variant: "error" });
            }
            return result.status;
        }
    );

    const { trigger: updateInvoiceStatus, isMutating: isUpdatingInvoiceStatus, error: updateError } = useSWRMutation(
        "updateInvoiceStatus",
        async (_key: string, { arg }: { arg: { invoiceId: string; data: InvoiceInterface.UpdateInvoiceStatus } }) => {
            const result = await InvoiceApi.updateInvoiceStatus(arg.invoiceId, arg.data);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã cập nhật trạng thái hóa đơn!", variant: "success" });
                mutate((key: any) => Array.isArray(key) && key[0] === "invoices", undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi cập nhật hóa đơn!", variant: "error" });
            }
            return result.status;
        }
    );

    const { trigger: deleteInvoice, isMutating: isDeletingInvoice, error: deleteError } = useSWRMutation(
        "deleteInvoice",
        async (_key: string, { arg }: { arg: { invoiceId: string } }) => {
            const result = await InvoiceApi.deleteInvoice(arg.invoiceId);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã xóa hóa đơn!", variant: "success" });
                mutate((key: any) => Array.isArray(key) && key[0] === "invoices", undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi xóa hóa đơn!", variant: "error" });
            }
            return result.status;
        }
    );

    return {
        createInvoice,
        isCreatingInvoice,
        createError,
        updateInvoiceStatus,
        isUpdatingInvoiceStatus,
        updateError,
        deleteInvoice,
        isDeletingInvoice,
        deleteError,
    };
};

export const useBillingPreview = (ledgerId: string | null) => {
    return useSWR(
        ledgerId ? ["billingPreview", ledgerId] : null,
        async () => {
            if (!ledgerId) return null;
            const result = await InvoiceApi.getBillingPreview(ledgerId);
            return result.status === 200
                ? result.data as InvoiceInterface.BillingPreview
                : null;
        }
    );
};
