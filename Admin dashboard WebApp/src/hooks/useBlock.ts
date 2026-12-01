import { BlockApi } from "@/services";
import { BlockInterface, PaginationResponse, QueryParams } from "@/types";
import { useState } from "react";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";

export const useBlocks = (yardId: number) => {
    return useSWR(
        ["blocks", yardId],
        async () => {
            const result = await BlockApi.getBlocks(yardId);
            return result.status === 200 ? result.data as BlockInterface.Block[] : [];
        },
        {
            dedupingInterval: 10000,
            revalidateOnFocus: false,
            revalidateIfStale: false,
        }
    )
}

export const useBlockDetail = (blockId: number) => {
    return useSWR(
        ["blockDetail", blockId],
        async () => {
            const result = await BlockApi.getBlockById(blockId);
            return result.status === 200 ? result.data as BlockInterface.Block : null;
        },
    )
}

export const useBlockOccupancy = (blockId: number) => {
    return useSWR(
        blockId ? ["blockOccupancy", blockId] : null,
        async () => {
            const result = await BlockApi.getBlockOccupancy(blockId);
            return result.status === 200 ? result.data as number[][][] : null;
        },
        {
            revalidateOnFocus: false,
            dedupingInterval: 5000,
            revalidateIfStale: false,
        }
    )
}

export const useBlock = () => {
    const { trigger: createBlock, isMutating: isCreatingBlock, error: createError } = useSWRMutation(
        "createBlock",
        async (_key: string, { arg }: { arg: BlockInterface.CreateBlock }) => {
            const result = await BlockApi.createBlock(arg);
            mutate(["blocks", arg.yardId], undefined, { revalidate: true });
            return result.status;
        }
    )
    const { trigger: updateBlock, isMutating: isUpdatingBlock, error: updateError } = useSWRMutation(
        "updateBlock",
        async (_key: string, { arg }: { arg: { blockId: number; data: BlockInterface.UpdateBlock } }) => {
            const result = await BlockApi.updateBlock(arg.blockId, arg.data);
            return result.status;
        }
    )
    const { trigger: deleteBlock, isMutating: isDeletingBlock, error: deleteError } = useSWRMutation(
        "deleteBlock",
        async (_key: string, { arg }: { arg: { blockId: number } }) => {
            const result = await BlockApi.deleteBlock(arg.blockId);
            return result.status;
        }
    )
    return {
        createBlock,
        isCreatingBlock,
        createError,
        updateBlock,
        isUpdatingBlock,
        updateError,
        deleteBlock,
        isDeletingBlock,
        deleteError,
    }
}
