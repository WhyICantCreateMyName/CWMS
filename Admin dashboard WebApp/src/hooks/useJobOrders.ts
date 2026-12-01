import { JobOrderApi } from "@/services";
import { JobOrderInterface, PaginationResponse, QueryParams } from "@/types";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";
import { useScreenSocket } from "./useSocket";
import { Toast } from "@/context/ToastContext";
import { useEffect } from "react";

export const useJobOrders = (params: JobOrderInterface.JobOrderQueryParams) => {
  const swr = useSWR(
    ["jobOrders", params],
    async () => {
      const result = await JobOrderApi.getJobOrders(params);
      return result.status === 200
        ? result.data as PaginationResponse<JobOrderInterface.JobOrder>
        : { data: [], limit: 0, page: 1, total: 0 };
    },
    {
      dedupingInterval: 10000,
      revalidateOnFocus: false,
    }
  );

  // Real-time synchronization integrated into the hook
  const { lastUpdate } = useScreenSocket("JobOrder");

  useEffect(() => {
    if (lastUpdate) {
      console.log("[useJobOrders] Socket update detected, mutating SWR cache...");
      swr.mutate();
    }
  }, [lastUpdate]);

  return swr;
};

export const useJobOrderDetail = (jobId: string) => {
  return useSWR(
    ["jobOrderDetail", jobId],
    async () => {
      const result = await JobOrderApi.getJobOrderById(jobId);
      return result.status === 200
        ? result.data as JobOrderInterface.JobOrder
        : null;
    }
  );
};

export const useJobOrder = () => {
  const { trigger: createJobOrder, isMutating: isCreatingJobOrder, error: createError } = useSWRMutation(
    "createJobOrder",
    async (_key: string, { arg }: { arg: JobOrderInterface.CreateJobOrder }) => {
      const result = await JobOrderApi.createJobOrder(arg);
      if (result.status === 200 || result.status === 201) {
        Toast.show({ title: "Thành công", message: result.data?.message || "Đã thêm mới lệnh công việc!", variant: "success" });
        mutate(["jobOrders", {}], undefined, { revalidate: true });
      } else {
        Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi thêm mới lệnh công việc!", variant: "error" });
      }
      return result.status;
    }
  );

  const { trigger: updateJobOrder, isMutating: isUpdatingJobOrder, error: updateError } = useSWRMutation(
    "updateJobOrder",
    async (_key: string, { arg }: { arg: { jobId: string; data: JobOrderInterface.UpdateJobOrder } }) => {
      const result = await JobOrderApi.updateJobOrder(arg.jobId, arg.data);
      if (result.status === 200) {
        Toast.show({ title: "Thành công", message: result.data?.message || "Đã cập nhật lệnh công việc!", variant: "success" });
      } else {
        Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi cập nhật lệnh công việc!", variant: "error" });
      }
      return result.status;
    }
  );

  const { trigger: deleteJobOrder, isMutating: isDeletingJobOrder, error: deleteError } = useSWRMutation(
    "deleteJobOrder",
    async (_key: string, { arg }: { arg: { jobId: string } }) => {
      const result = await JobOrderApi.deleteJobOrder(arg.jobId);
      if (result.status === 200) {
        Toast.show({ title: "Thành công", message: result.data?.message || "Đã hủy lệnh công việc!", variant: "success" });
      } else {
        Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi hủy lệnh công việc!", variant: "error" });
      }
      return result.status;
    }
  );

  return {
    createJobOrder,
    isCreatingJobOrder,
    createError,
    updateJobOrder,
    isUpdatingJobOrder,
    updateError,
    deleteJobOrder,
    isDeletingJobOrder,
    deleteError,
  };
};

