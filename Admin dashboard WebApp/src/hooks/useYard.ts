import { YardApi } from "@/services";
import { YardInterface, PaginationResponse, QueryParams } from "@/types";
import { useState } from "react";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";
import { Toast } from "@/context/ToastContext";

export const useYards = (params: QueryParams) => {
    return useSWR(
        ["yards", params],
        async () => {
            const result = await YardApi.getYards(params);
            return result.status === 200 ? result.data as { data: YardInterface.Yard[], total: number } : { data: [], total: 0 };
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
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã thêm mới bãi!", variant: "success" });
                mutate(["yards", { page: 1, status: "" }], undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi thêm mới bãi!", variant: "error" });
            }
            return result.status;
        }
    )
    const { trigger: updateYard, isMutating: isUpdatingYard, error: updateError } = useSWRMutation(
        "updateYard",
        async (_key: string, { arg }: { arg: { yardId: number; data: YardInterface.UpdateYard } }) => {
            const result = await YardApi.updateYard(arg.yardId, arg.data);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã cập nhật bãi!", variant: "success" });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi cập nhật bãi!", variant: "error" });
            }
            return result.status;
        }
    )
    const { trigger: deleteYard, isMutating: isDeletingYard, error: deleteError } = useSWRMutation(
        "deleteYard",
        async (_key: string, { arg }: { arg: { yardId: number } }) => {
            const result = await YardApi.deleteYard(arg.yardId);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã xóa bãi!", variant: "success" });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi xóa bãi!", variant: "error" });
            }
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
