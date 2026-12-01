import useSWR from 'swr';
import useSWRMutation from 'swr/mutation';
import * as jobService from '@/services/jobService';

export const useActiveJob = (driverId: string | undefined) => {
    const swr = useSWR(
        driverId ? ['activeJob', driverId] : null,
        async () => {
            const jobs = await jobService.getMyActiveJobs(driverId!);
            return jobs.length > 0 ? jobs[0] : null;
        },
        {
            revalidateOnFocus: false,
            dedupingInterval: 5000,
        }
    );

    const { trigger: acceptJob, isMutating: isAccepting } = useSWRMutation(
        'acceptJob',
        async (_url: string, { arg }: { arg: string }) => {
            await jobService.acceptJob(arg);
            await swr.mutate();
        }
    );

    const { trigger: pickUpJob, isMutating: isPickingUp } = useSWRMutation(
        'pickUpJob',
        async (_url: string, { arg }: { arg: string }) => {
            await jobService.pickUpJob(arg);
            await swr.mutate();
        }
    );

    return {
        activeJob: swr.data || null,
        loading: swr.isLoading || swr.isValidating || isAccepting || isPickingUp,
        error: swr.error,
        mutate: swr.mutate,
        acceptJob,
        pickUpJob,
    };
};
