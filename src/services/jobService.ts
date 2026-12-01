import axios from './axios';

export interface JobOrder {
    jobId: string;
    jobType: string;
    status: 'PENDING' | 'IN_PROGRESS' | 'PICKED_UP' | 'GATE_CHECKED' | 'YARD_CHECKED' | 'COMPLETED' | 'CANCELLED';
    isoCode: string;
    container?: {
        isoCode: string;
        sizeType: string;
    };
    from?: string;
    to?: string;
    startLat?: number;
    startLng?: number;
    startName?: string;
    endLat?: number;
    endLng?: number;
    endName?: string;
    routeGeometry?: string;
    occupiedPos?: string;
    block?: {
        blockId: number;
        blockName: string;
    };
    ePodUrl?: string;
}

export const getMyActiveJobs = async (driverId: string) => {
    const response = await axios.get(`/job-order`, {
        params: {
            driverId,
            limit: 5
        }
    });

    const allJobs: JobOrder[] = response.data?.data || [];
    const activeJobs = Array.isArray(allJobs) ? allJobs.filter(j =>
        (j?.status !== 'COMPLETED' && j?.status !== 'CANCELLED') ||
        (j?.status === 'COMPLETED' && !j?.ePodUrl)
    ) : [];

    return activeJobs;
};

export const acceptJob = async (jobId: string) => {
    return await axios.patch(`/job-order/${jobId}/accept`);
};

export const pickUpJob = async (jobId: string) => {
    return await axios.patch(`/job-order/${jobId}/pickup`);
};

export const updateJobStatus = async (jobId: string, status: string) => {
    return await axios.put(`/job-order/${jobId}`, {
        status
    });
};

export const completeJob = async (jobId: string, signatureBase64: string) => {
    const formData = new FormData();
    if (signatureBase64) {
        formData.append('signatureBase64', signatureBase64);
    }
    return await axios.patch(`/job-order/${jobId}/complete`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
};
