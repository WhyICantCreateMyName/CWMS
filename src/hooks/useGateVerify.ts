import useSWR from 'swr';
import useSWRMutation from 'swr/mutation';
import * as GateApi from '@/services/gateApi';

export const useGateVerify = (isoCode: string | undefined) => {
    const swr = useSWR(
        isoCode ? ['verifyContainer', isoCode] : null,
        async () => {
            const res = await GateApi.verifyContainer(isoCode!);
            return res.status === 200 ? res.data : null;
        },
        {
            revalidateOnFocus: false,
            dedupingInterval: 5000,
        }
    );

    const { trigger: checkIn, isMutating: isCheckingIn } = useSWRMutation(
        'gateCheckIn',
        async (_url: string, { arg }: { arg: { jobId: string; sealNo: string; licensePlate: string; eirs?: GateApi.EirItem[] } }) => {
            const res = await GateApi.gateCheckIn(arg.jobId, {
                sealNo: arg.sealNo,
                licensePlate: arg.licensePlate,
                eirs: arg.eirs,
            });
            await swr.mutate();
            return res;
        }
    );

    const { trigger: checkOut, isMutating: isCheckingOut } = useSWRMutation(
        'gateCheckOut',
        async (_url: string, { arg }: { arg: { jobId: string; signatureBase64?: string; eirs?: GateApi.EirItem[] } }) => {
            const res = await GateApi.gateCheckOut(arg.jobId, {
                signatureBase64: arg.signatureBase64,
                eirs: arg.eirs,
            });
            await swr.mutate();
            return res;
        }
    );

    return {
        jobDetails: swr.data || null,
        loading: swr.isLoading || swr.isValidating || isCheckingIn || isCheckingOut,
        error: swr.error,
        mutate: swr.mutate,
        checkIn,
        checkOut,
    };
};
