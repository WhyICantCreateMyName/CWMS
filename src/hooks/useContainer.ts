import { ContainerApi } from "@/services";
import { ContainerInterface, PaginationResponse, QueryParams } from "@/types";
import { useState } from "react";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";

export const useContainers = (params: QueryParams) => {
    return useSWR(
        ["containers", params],
        async () => {
            const result = await ContainerApi.getContainers(params);
            console.log(result);
            return result.status === 200 ? result.data as PaginationResponse<ContainerInterface.Container> : { data: [], limit: 0, page: 1, total: 0 };
        },
        {
            dedupingInterval: 10000,
            revalidateOnFocus: false,
        }
    )
}

export const useContainer = () => {
    const { trigger: createContainer, isMutating: isCreatingContainer, error: createError } = useSWRMutation(
        "createContainer",
        async (_key: string, { arg }: { arg: ContainerInterface.CreateContainer }) => {
            const result = await ContainerApi.createContainer(arg);
            mutate(["containers", { page: 1, status }], undefined, { revalidate: true });
            return result.status;
        }
    )
    const { trigger: updateContainer, isMutating: isUpdatingContainer, error: updateError } = useSWRMutation(
        "updateContainer",
        async (_key: string, { arg }: { arg: { isoCode: string; data: ContainerInterface.UpdateContainer } }) => {
            const result = await ContainerApi.updateContainer(arg.isoCode, arg.data);
            return result.status;
        }
    )
    const { trigger: deleteContainer, isMutating: isDeletingContainer, error: deleteError } = useSWRMutation(
        "deleteContainer",
        async (_key: string, { arg }: { arg: { isoCode: string } }) => {
            const result = await ContainerApi.deleteContainer(arg.isoCode);
            return result.status;
        }
    )
    return {
        createContainer,
        isCreatingContainer,
        createError,
        updateContainer,
        isUpdatingContainer,
        updateError,
        deleteContainer,
        isDeletingContainer,
        deleteError,
    }
}
