import { InvoiceApi } from "@/services";
import { InvoiceInterface, PaginationResponse, QueryParams } from "@/types";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";

interface InvoiceQueryParams extends QueryParams {
    customerId?: string;
    contractId?: string;
}

export const useInvoices = (params: InvoiceQueryParams) => {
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
            mutate((key: any) => Array.isArray(key) && key[0] === "invoices", undefined, { revalidate: true });
            return result.status;
        }
    );

    const { trigger: updateInvoiceStatus, isMutating: isUpdatingInvoiceStatus, error: updateError } = useSWRMutation(
        "updateInvoiceStatus",
        async (_key: string, { arg }: { arg: { invoiceId: string; data: InvoiceInterface.UpdateInvoiceStatus } }) => {
            const result = await InvoiceApi.updateInvoiceStatus(arg.invoiceId, arg.data);
            mutate((key: any) => Array.isArray(key) && key[0] === "invoices", undefined, { revalidate: true });
            return result.status;
        }
    );

    const { trigger: deleteInvoice, isMutating: isDeletingInvoice, error: deleteError } = useSWRMutation(
        "deleteInvoice",
        async (_key: string, { arg }: { arg: { invoiceId: string } }) => {
            const result = await InvoiceApi.deleteInvoice(arg.invoiceId);
            mutate((key: any) => Array.isArray(key) && key[0] === "invoices", undefined, { revalidate: true });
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
