import { InventoryLedgerApi } from "@/services";
import { InventoryLedgerInterface, PaginationResponse, QueryParams, IotDeviceInterface } from "@/types";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";
import { Toast } from "@/context/ToastContext";

export const useInventoryLedgers = (params: InventoryLedgerInterface.InventoryLedgerQueryParams) => {
  return useSWR(
    ["inventoryLedgers", params],
    async () => {
      const result = await InventoryLedgerApi.getInventoryLedgers(params);
      return result.status === 200
        ? result.data as PaginationResponse<InventoryLedgerInterface.InventoryLedger>
        : { data: [], limit: 0, page: 1, total: 0 };
    },
    {
      dedupingInterval: 10000,
      revalidateOnFocus: false,
      revalidateIfStale: false,
    }
  );
};

export const useInventoryLedgerDetail = (id: string) => {
  return useSWR(
    ["inventoryLedgerDetail", id],
    async () => {
      const result = await InventoryLedgerApi.getInventoryLedgerById(id);
      return result.status === 200 ? result.data as InventoryLedgerInterface.InventoryLedger : null;
    }
  );
};

export const useInventoryLedger = () => {
  const { trigger: createLedger, isMutating: isCreating, error: createError } = useSWRMutation(
    "createInventoryLedger",
    async (_key: string, { arg }: { arg: InventoryLedgerInterface.CreateInventoryLedger }) => {
      const result = await InventoryLedgerApi.createInventoryLedger(arg);
      if (result.status === 200 || result.status === 201) {
        Toast.show({ title: "Thành công", message: result.data?.message || "Đã thêm mới sổ lưu kho!", variant: "success" });
        mutate((key) => Array.isArray(key) && key[0] === "inventoryLedgers");
      } else {
        Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi thêm mới sổ lưu kho!", variant: "error" });
      }
      return result.status;
    }
  );

  const { trigger: updateLedger, isMutating: isUpdating, error: updateError } = useSWRMutation(
    "updateInventoryLedger",
    async (_key: string, { arg }: { arg: { id: string; data: InventoryLedgerInterface.UpdateInventoryLedger } }) => {
      const result = await InventoryLedgerApi.updateInventoryLedger(arg.id, arg.data);
      if (result.status === 200) {
        Toast.show({ title: "Thành công", message: result.data?.message || "Đã cập nhật sổ lưu kho!", variant: "success" });
        mutate((key) => Array.isArray(key) && key[0] === "inventoryLedgers");
      } else {
        Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi cập nhật sổ lưu kho!", variant: "error" });
      }
      return result.status;
    }
  );

  const { trigger: deleteLedger, isMutating: isDeleting, error: deleteError } = useSWRMutation(
    "deleteInventoryLedger",
    async (_key: string, { arg }: { arg: { id: string } }) => {
      const result = await InventoryLedgerApi.deleteInventoryLedger(arg.id);
      if (result.status === 200) {
        Toast.show({ title: "Thành công", message: result.data?.message || "Đã xóa sổ lưu kho!", variant: "success" });
        mutate((key) => Array.isArray(key) && key[0] === "inventoryLedgers");
      } else {
        Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi xóa sổ lưu kho!", variant: "error" });
      }
      return result.status;
    }
  );

  return {
    createLedger,
    isCreating,
    createError,
    updateLedger,
    isUpdating,
    updateError,
    deleteLedger,
    isDeleting,
    deleteError,
  };
};

export const useContainerHistory = (isoCode: string | null, page: number = 1, limit: number = 10) => {
  const { data, error, mutate, isLoading } = useSWR(
    isoCode ? ["inventoryLedgerHistory", isoCode, page, limit] : null,
    async () => {
      const result = await InventoryLedgerApi.getContainerHistory(isoCode!, page, limit);
      return result.status === 200 ? result.data as PaginationResponse<IotDeviceInterface.IotDeviceStatus> : null;
    }
  );

  return {
    data,
    isLoading,
    isError: error,
    mutate,
  };
};
