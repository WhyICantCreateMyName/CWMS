import { CargoTypeApi } from "@/services";
import { CargoTypeInterface, PaginationResponse, QueryParams } from "@/types";
import { useState } from "react";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";
import { Toast } from "@/context/ToastContext";

export const useCargoTypes = (params: QueryParams) => {
    return useSWR(
        ["cargoTypes", params],
        async () => {
            const result = await CargoTypeApi.getCargoTypes(params);
            return result.status === 200 ? result.data as PaginationResponse<CargoTypeInterface.CargoType> : { data: [], limit: 0, page: 1, total: 0 };
        },
        {
            dedupingInterval: 10000,
            revalidateOnFocus: false,
        }
    )
}

export const useCargoType = () => {
    const { trigger: createCargoType, isMutating: isCreatingCargoType, error: createError } = useSWRMutation(
        "createCargoType",
        async (_key: string, { arg }: { arg: CargoTypeInterface.CreateCargoType }) => {
            const result = await CargoTypeApi.createCargoType(arg);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã thêm mới loại hàng hóa!", variant: "success" });
                mutate(["cargoTypes", { page: 1, status: "" }], undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi thêm mới loại hàng hóa!", variant: "error" });
            }
            return result.status;
        }
    )
    const { trigger: updateCargoType, isMutating: isUpdatingCargoType, error: updateError } = useSWRMutation(
        "updateCargoType",
        async (_key: string, { arg }: { arg: CargoTypeInterface.UpdateCargoType }) => {
            const result = await CargoTypeApi.updateCargoType(arg);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã cập nhật loại hàng hóa!", variant: "success" });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi cập nhật loại hàng hóa!", variant: "error" });
            }
            return result.status;
        }
    )
    const { trigger: deleteCargoType, isMutating: isDeletingCargoType, error: deleteError } = useSWRMutation(
        "deleteCargoType",
        async (_key: string, { arg }: { arg: { typeId: number } }) => {
            const result = await CargoTypeApi.deleteCargoType(arg.typeId);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã xóa loại hàng hóa!", variant: "success" });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi xóa loại hàng hóa!", variant: "error" });
            }
            return result.status;
        }
    )
    return {
        createCargoType,
        isCreatingCargoType,
        createError,
        updateCargoType,
        isUpdatingCargoType,
        updateError,
        deleteCargoType,
        isDeletingCargoType,
        deleteError,
    }
}