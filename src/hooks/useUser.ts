import { UserApi } from "@/services";
import { UserInterface, PaginationResponse, QueryParams } from "@/types";
import { useState } from "react";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";
import { Toast } from "@/context/ToastContext";

export const useUsers = (params: UserInterface.UserQueryParams) => {
    return useSWR(
        ["users", params],
        async () => {
            const result = await UserApi.getUsers(params);
            console.log("user: " + result);
            return result.status === 200 ? result.data as PaginationResponse<UserInterface.User> : { data: [], limit: 0, page: 1, total: 0 };
        },
        {
            dedupingInterval: 10000,
            revalidateOnFocus: false,
        }
    )
}

export const useUser = () => {
    const { trigger: createUser, isMutating: isCreatingUser, error: createError } = useSWRMutation(
        "createUser",
        async (_key: string, { arg }: { arg: UserInterface.Register }) => {
            const result = await UserApi.createUser(arg);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã thêm mới tài khoản!", variant: "success" });
                mutate(["users", { page: 1, status: "" }], undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi thêm mới tài khoản!", variant: "error" });
            }
            return result.status;
        }
    )
    const { trigger: updateUser, isMutating: isUpdatingUser, error: updateError } = useSWRMutation(
        "updateUser",
        async (_key: string, { arg }: { arg: { userId: string; data: UserInterface.UpdateUser } }) => {
            const result = await UserApi.updateUser(arg.userId, arg.data);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã cập nhật tài khoản!", variant: "success" });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi cập nhật tài khoản!", variant: "error" });
            }
            return result.status;
        }
    )
    const { trigger: deleteUser, isMutating: isDeletingUser, error: deleteError } = useSWRMutation(
        "deleteUser",
        async (_key: string, { arg }: { arg: { userId: string } }) => {
            const result = await UserApi.deleteUser(arg.userId);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã xóa tài khoản!", variant: "success" });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi xóa tài khoản!", variant: "error" });
            }
            return result.status;
        }
    )
    return {
        createUser,
        isCreatingUser,
        createError,
        updateUser,
        isUpdatingUser,
        updateError,
        deleteUser,
        isDeletingUser,
        deleteError,
    }
}
