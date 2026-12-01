import { IotDeviceApi } from "@/services";
import { IotDeviceInterface, PaginationResponse, QueryParams } from "@/types";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";
import { useEffect } from "react";
import { useScreenSocket } from "./useSocket";
import { Toast } from "@/context/ToastContext";

export const useIotDevices = (params: QueryParams) => {
    return useSWR(
        ["iot-devices", params],
        async () => {
            const result = await IotDeviceApi.getIotDevices(params);
            return result.status === 200 ? result.data as PaginationResponse<IotDeviceInterface.IotDevice> : { data: [], limit: 0, page: 1, total: 0 };
        },
        {
            dedupingInterval: 10000,
            revalidateOnFocus: false,
        }
    )
}

export const useIotDeviceStatus = () => {
    const swr = useSWR(
        "iot-device-status",
        async () => {
            const result = await IotDeviceApi.getIotDeviceStatus();
            return result.status === 200 ? result.data as IotDeviceInterface.IotDeviceStatus[] : [];
        },
        {
            refreshInterval: 30000,
            revalidateOnFocus: true,
        }
    )

    const { lastUpdate } = useScreenSocket("YardMap");

    useEffect(() => {
        if (lastUpdate) {
            swr.mutate();
        }
    }, [lastUpdate]);

    return swr;
}

export const useIotDevice = () => {
    const { trigger: createIotDevice, isMutating: isCreating } = useSWRMutation(
        "createIotDevice",
        async (_key: string, { arg }: { arg: IotDeviceInterface.CreateIotDevice }) => {
            const result = await IotDeviceApi.createIotDevice(arg);
            if (result.status === 201) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã thêm mới thiết bị IoT!", variant: "success" });
                mutate(["iot-devices", { page: 1 }], undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi thêm mới thiết bị!", variant: "error" });
            }
            return result.status;
        }
    )

    const { trigger: updateIotDevice, isMutating: isUpdating } = useSWRMutation(
        "updateIotDevice",
        async (_key: string, { arg }: { arg: { macAddress: string; data: IotDeviceInterface.UpdateIotDevice } }) => {
            const result = await IotDeviceApi.updateIotDevice(arg.macAddress, arg.data);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã cập nhật thiết bị!", variant: "success" });
                mutate((key: any) => Array.isArray(key) && key[0] === "iot-devices", undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi cập nhật thiết bị!", variant: "error" });
            }
            return result.status;
        }
    )

    const { trigger: deleteIotDevice, isMutating: isDeleting } = useSWRMutation(
        "deleteIotDevice",
        async (_key: string, { arg }: { arg: { macAddress: string } }) => {
            const result = await IotDeviceApi.deleteIotDevice(arg.macAddress);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã xóa thiết bị!", variant: "success" });
                mutate((key: any) => Array.isArray(key) && key[0] === "iot-devices", undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi xóa thiết bị!", variant: "error" });
            }
            return result.status;
        }
    )

    const { trigger: pairDevice, isMutating: isPairing } = useSWRMutation(
        "pairIotDevice",
        async (_key: string, { arg }: { arg: IotDeviceInterface.PairIotDevice }) => {
            const result = await IotDeviceApi.pairIotDevice(arg);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Ghép nối thiết bị thành công!", variant: "success" });
                mutate((key: any) => Array.isArray(key) && key[0] === "iot-devices", undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi ghép nối thiết bị!", variant: "error" });
            }
            return result.status;
        }
    )

    const { trigger: wakeDevice, isMutating: isWaking } = useSWRMutation(
        "wakeIotDevice",
        async (_key: string, { arg }: { arg: string }) => {
            const result = await IotDeviceApi.wakeIotDevice(arg);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã gửi lệnh Wake!", variant: "success" });
                mutate((key: any) => Array.isArray(key) && key[0] === "iot-devices", undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi gửi lệnh Wake!", variant: "error" });
            }
            return result.status;
        }
    )

    const { trigger: sleepDevice, isMutating: isSleeping } = useSWRMutation(
        "sleepIotDevice",
        async (_key: string, { arg }: { arg: string }) => {
            const result = await IotDeviceApi.sleepIotDevice(arg);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã gửi lệnh Sleep!", variant: "success" });
                mutate((key: any) => Array.isArray(key) && key[0] === "iot-devices", undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi gửi lệnh Sleep!", variant: "error" });
            }
            return result.status;
        }
    )

    const { trigger: identifyDevice, isMutating: isIdentifying } = useSWRMutation(
        "identifyIotDevice",
        async (_key: string, { arg }: { arg: string }) => {
            const result = await IotDeviceApi.identifyIotDevice(arg);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã gửi lệnh Identify!", variant: "success" });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi gửi lệnh Identify!", variant: "error" });
            }
            return result.status;
        }
    )

    const { trigger: updateFirmware, isMutating: isUpdatingFirmware } = useSWRMutation(
        "updateFirmware",
        async (_key: string, { arg }: { arg: { macAddresses: string[]; file: File } }) => {
            const result = await IotDeviceApi.updateFirmware(arg.macAddresses, arg.file);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Cập nhật Firmware thành công!", variant: "success" });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi cập nhật Firmware!", variant: "error" });
            }
            return result.status;
        }
    )

    return {
        createIotDevice,
        isCreating,
        updateIotDevice,
        isUpdating,
        deleteIotDevice,
        isDeleting,
        pairDevice,
        isPairing,
        wakeDevice,
        isWaking,
        sleepDevice,
        isSleeping,
        identifyDevice,
        isIdentifying,
        updateFirmware,
        isUpdatingFirmware
    }
}

