import { VehicleApi } from "@/services";
import { VehicleInterface, PaginationResponse, QueryParams } from "@/types";
import { useState } from "react";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";

export const useVehicles = (params: QueryParams) => {
    return useSWR(
        ["vehicles", params],
        async () => {
            const result = await VehicleApi.getVehicles(params);
            console.log(result);
            return result.status === 200 ? result.data as PaginationResponse<VehicleInterface.Vehicle> : { data: [], limit: 0, page: 1, total: 0 };
        },
        {
            dedupingInterval: 10000,
            revalidateOnFocus: false,
        }
    )
}

export const useVehicle = () => {
    const { trigger: createVehicle, isMutating: isCreatingVehicle, error: createError } = useSWRMutation(
        "createVehicle",
        async (_key: string, { arg }: { arg: VehicleInterface.CreateVehicle }) => {
            const result = await VehicleApi.createVehicle(arg);
            mutate(["vehicles", { page: 1, status }], undefined, { revalidate: true });
            return result.status;
        }
    )
    const { trigger: updateVehicle, isMutating: isUpdatingVehicle, error: updateError } = useSWRMutation(
        "updateVehicle",
        async (_key: string, { arg }: { arg: { vehicleId: number; data: VehicleInterface.UpdateVehicle } }) => {
            const result = await VehicleApi.updateVehicle(arg.vehicleId, arg.data);
            return result.status;
        }
    )
    const { trigger: deleteVehicle, isMutating: isDeletingVehicle, error: deleteError } = useSWRMutation(
        "deleteVehicle",
        async (_key: string, { arg }: { arg: { vehicleId: number } }) => {
            const result = await VehicleApi.deleteVehicle(arg.vehicleId);
            return result.status;
        }
    )
    return {
        createVehicle,
        isCreatingVehicle,
        createError,
        updateVehicle,
        isUpdatingVehicle,
        updateError,
        deleteVehicle,
        isDeletingVehicle,
        deleteError,
    }
}
