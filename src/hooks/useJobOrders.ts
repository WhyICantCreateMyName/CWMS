import { JobOrderApi } from "@/services";
import { JobOrderInterface, PaginationResponse, QueryParams } from "@/types";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";
import { useEffect } from "react";
import { useScreenSocket } from "./useSocket";

interface JobOrderQueryParams extends QueryParams {
  isoCode?: string;
  driverId?: string;
}

export const useJobOrders = (params: JobOrderQueryParams) => {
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
      mutate(["jobOrders", {}], undefined, { revalidate: true });
      return result.status;
    }
  );

  const { trigger: updateJobOrder, isMutating: isUpdatingJobOrder, error: updateError } = useSWRMutation(
    "updateJobOrder",
    async (_key: string, { arg }: { arg: { jobId: string; data: JobOrderInterface.UpdateJobOrder } }) => {
      const result = await JobOrderApi.updateJobOrder(arg.jobId, arg.data);
      return result.status;
    }
  );

  const { trigger: deleteJobOrder, isMutating: isDeletingJobOrder, error: deleteError } = useSWRMutation(
    "deleteJobOrder",
    async (_key: string, { arg }: { arg: { jobId: string } }) => {
      const result = await JobOrderApi.deleteJobOrder(arg.jobId);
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
