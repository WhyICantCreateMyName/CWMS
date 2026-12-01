import { ContractApi } from "@/services";
import { ContractInterface, PaginationResponse } from "@/types";
import useSWRMutation from "swr/mutation";
import { Toast } from "@/context/ToastContext";
import useSWR, { mutate } from "swr";

export const useContracts = (params: ContractInterface.ContractQueryParams) => {
    return useSWR(
        ["contracts", params],
        async () => {
            const result = await ContractApi.getContracts(params);
            return result.status === 200
                ? result.data as PaginationResponse<ContractInterface.Contract>
                : { data: [], limit: 0, page: 1, total: 0 };
        },
        {
            dedupingInterval: 10000,
            revalidateOnFocus: false,
        }
    );
};

export const useContractDetail = (contractId: string) => {
    return useSWR(
        ["contractDetail", contractId],
        async () => {
            const result = await ContractApi.getContractById(contractId);
            return result.status === 200
                ? result.data as ContractInterface.Contract
                : null;
        }
    );
};

export const useContract = () => {
    const { trigger: createContract, isMutating: isCreatingContract, error: createError } = useSWRMutation(
        "createContract",
        async (_key: string, { arg }: { arg: ContractInterface.CreateContract }) => {
            const result = await ContractApi.createContract(arg);
            if (result.status === 200 || result.status === 201) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã thêm mới hợp đồng!", variant: "success" });
                mutate((key: any) => Array.isArray(key) && key[0] === "contracts", undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi thêm mới hợp đồng!", variant: "error" });
            }
            return result.status;
        }
    );

    const { trigger: updateContract, isMutating: isUpdatingContract, error: updateError } = useSWRMutation(
        "updateContract",
        async (_key: string, { arg }: { arg: { contractId: string; data: ContractInterface.UpdateContract } }) => {
            const result = await ContractApi.updateContract(arg.contractId, arg.data);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã cập nhật hợp đồng!", variant: "success" });
                mutate((key: any) => Array.isArray(key) && key[0] === "contracts", undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi cập nhật hợp đồng!", variant: "error" });
            }
            return result.status;
        }
    );

    const { trigger: deleteContract, isMutating: isDeletingContract, error: deleteError } = useSWRMutation(
        "deleteContract",
        async (_key: string, { arg }: { arg: { contractId: string } }) => {
            const result = await ContractApi.deleteContract(arg.contractId);
            if (result.status === 200) {
                Toast.show({ title: "Thành công", message: result.data?.message || "Đã hủy hợp đồng!", variant: "success" });
                mutate((key: any) => Array.isArray(key) && key[0] === "contracts", undefined, { revalidate: true });
            } else {
                Toast.show({ title: "Lỗi", message: result.data?.message || "Có lỗi xảy ra khi xóa hợp đồng!", variant: "error" });
            }
            return result.status;
        }
    );

    return {
        createContract,
        isCreatingContract,
        createError,
        updateContract,
        isUpdatingContract,
        updateError,
        deleteContract,
        isDeletingContract,
        deleteError,
    };
};
