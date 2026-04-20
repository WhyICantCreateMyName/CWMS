import { UserApi } from "@/services";
import { UserInterface, PaginationResponse, QueryParams } from "@/types";
import { useState } from "react";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";

export const useUsers = (params: QueryParams) => {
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
            mutate(["users", { page: 1, status }], undefined, { revalidate: true });
            return result.status;
        }
    )
    const { trigger: updateUser, isMutating: isUpdatingUser, error: updateError } = useSWRMutation(
        "updateUser",
        async (_key: string, { arg }: { arg: { userId: string; data: UserInterface.UpdateUser } }) => {
            const result = await UserApi.updateUser(arg.userId, arg.data);
            return result.status;
        }
    )
    const { trigger: deleteUser, isMutating: isDeletingUser, error: deleteError } = useSWRMutation(
        "deleteUser",
        async (_key: string, { arg }: { arg: { userId: string } }) => {
            const result = await UserApi.deleteUser(arg.userId);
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
