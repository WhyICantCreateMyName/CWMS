import { CustomerApi } from "@/services";
import { CustomerInterface, PaginationResponse } from "@/types";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";
import { Toast } from "@/context/ToastContext";

export const useCustomers = (params: CustomerInterface.CustomerQueryParams) => {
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
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã thêm mới khách hàng!", variant: "success" });
                mutate(["customers", { page: 1, status: "" }], undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi thêm mới khách hàng!", variant: "error" });
            }
            return result.status;
        }
    )
    const { trigger: updateCustomer, isMutating: isUpdatingCustomer, error: updateError } = useSWRMutation(
        "updateCustomer",
        async (_key: string, { arg }: { arg: { id: string; data: CustomerInterface.UpdateCustomer } }) => {
            const result = await CustomerApi.updateCustomer(arg.id, arg.data);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã cập nhật khách hàng!", variant: "success" });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi cập nhật khách hàng!", variant: "error" });
            }
            return result.status;
        }
    )
    const { trigger: deleteCustomer, isMutating: isDeletingCustomer, error: deleteError } = useSWRMutation(
        "deleteCustomer",
        async (_key: string, { arg }: { arg: { id: string } }) => {
            const result = await CustomerApi.deleteCustomer(arg.id);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã xóa khách hàng!", variant: "success" });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi xóa khách hàng!", variant: "error" });
            }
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
