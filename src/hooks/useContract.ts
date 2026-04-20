import { ContractApi } from "@/services";
import { ContractInterface, PaginationResponse, QueryParams } from "@/types";
import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";

interface ContractQueryParams extends QueryParams {
    customerId?: string;
}

export const useContracts = (params: ContractQueryParams) => {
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
            mutate((key: any) => Array.isArray(key) && key[0] === "contracts", undefined, { revalidate: true });
            return result.status;
        }
    );

    const { trigger: updateContract, isMutating: isUpdatingContract, error: updateError } = useSWRMutation(
        "updateContract",
        async (_key: string, { arg }: { arg: { contractId: string; data: ContractInterface.UpdateContract } }) => {
            const result = await ContractApi.updateContract(arg.contractId, arg.data);
            mutate((key: any) => Array.isArray(key) && key[0] === "contracts", undefined, { revalidate: true });
            return result.status;
        }
    );

    const { trigger: deleteContract, isMutating: isDeletingContract, error: deleteError } = useSWRMutation(
        "deleteContract",
        async (_key: string, { arg }: { arg: { contractId: string } }) => {
            const result = await ContractApi.deleteContract(arg.contractId);
            mutate((key: any) => Array.isArray(key) && key[0] === "contracts", undefined, { revalidate: true });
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
