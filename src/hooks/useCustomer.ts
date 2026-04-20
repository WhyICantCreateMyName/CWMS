import { CustomerApi } from "@/services";
import { CustomerInterface, PaginationResponse, QueryParams } from "@/types";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";

export const useCustomers = (params: QueryParams) => {
    return useSWR(
        ["customers", params],
        async () => {
            const result = await CustomerApi.getCustomers(params);
            return result.status === 200 ? result.data as PaginationResponse<CustomerInterface.Customer> : { data: [], limit: 0, page: 1, total: 0 };
        },
        {
            dedupingInterval: 10000,
            revalidateOnFocus: false,
        }
    )
}

export const useCustomer = () => {
    const { trigger: createCustomer, isMutating: isCreatingCustomer, error: createError } = useSWRMutation(
        "createCustomer",
        async (_key: string, { arg }: { arg: CustomerInterface.CreateCustomer }) => {
            const result = await CustomerApi.createCustomer(arg);
            mutate(["customers", { page: 1, status }], undefined, { revalidate: true });
            return result.status;
        }
    )
    const { trigger: updateCustomer, isMutating: isUpdatingCustomer, error: updateError } = useSWRMutation(
        "updateCustomer",
        async (_key: string, { arg }: { arg: { id: string; data: CustomerInterface.UpdateCustomer } }) => {
            const result = await CustomerApi.updateCustomer(arg.id, arg.data);
            return result.status;
        }
    )
    const { trigger: deleteCustomer, isMutating: isDeletingCustomer, error: deleteError } = useSWRMutation(
        "deleteCustomer",
        async (_key: string, { arg }: { arg: { id: string } }) => {
            const result = await CustomerApi.deleteCustomer(arg.id);
            return result.status;
        }
    )
    return {
        createCustomer,
        isCreatingCustomer,
        createError,
        updateCustomer,
        isUpdatingCustomer,
        updateError,
        deleteCustomer,
        isDeletingCustomer,
        deleteError,
    }
}
