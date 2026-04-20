import { YardApi } from "@/services";
import { YardInterface, PaginationResponse, QueryParams } from "@/types";
import { useState } from "react";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";

export const useYards = (params: QueryParams) => {
    return useSWR(
        ["yards", params],
        async () => {
            const result = await YardApi.getYards(params);
            return result.status === 200 ? result.data as PaginationResponse<YardInterface.Yard> : { data: [], limit: 0, page: 1, total: 0 };
        },
        {
            dedupingInterval: 10000,
            revalidateOnFocus: false,
        }
    )
}

export const useYardDetail = (yardId: number) => {
    return useSWR(
        ["yardDetail", yardId],
        async () => {
            const result = await YardApi.getYardById(yardId);
            return result.status === 200 ? result.data as YardInterface.Yard : null;
        },
    )
}

export const useYard = () => {
    const { trigger: createYard, isMutating: isCreatingYard, error: createError } = useSWRMutation(
        "createYard",
        async (_key: string, { arg }: { arg: YardInterface.CreateYard }) => {
            const result = await YardApi.createYard(arg);
            mutate(["yards", { page: 1, status }], undefined, { revalidate: true });
            return result.status;
        }
    )
    const { trigger: updateYard, isMutating: isUpdatingYard, error: updateError } = useSWRMutation(
        "updateYard",
        async (_key: string, { arg }: { arg: { yardId: number; data: YardInterface.UpdateYard } }) => {
            const result = await YardApi.updateYard(arg.yardId, arg.data);
            return result.status;
        }
    )
    const { trigger: deleteYard, isMutating: isDeletingYard, error: deleteError } = useSWRMutation(
        "deleteYard",
        async (_key: string, { arg }: { arg: { yardId: number } }) => {
            const result = await YardApi.deleteYard(arg.yardId);
            return result.status;
        }
    )
    return {
        createYard,
        isCreatingYard,
        createError,
        updateYard,
        isUpdatingYard,
        updateError,
        deleteYard,
        isDeletingYard,
        deleteError,
    }
}
