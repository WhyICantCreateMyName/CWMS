import axios from './axios';

export interface JobOrder {
    jobId: string;
    jobType: string;
    status: 'PENDING' | 'IN_PROGRESS' | 'GATE_CHECKED' | 'YARD_CHECKED' | 'COMPLETED' | 'CANCELLED';
    isoCode: string;
    container?: {
        isoCode: string;
        sizeType: string;
    };
    from?: string; // Mocked for now in UI, but could come from API
    to?: string;
    startLat?: number;
    startLng?: number;
    startName?: string;
    endLat?: number;
    endLng?: number;
    endName?: string;
    routeGeometry?: string;
}

export const getMyActiveJobs = async (driverId: string) => {
    const response = await axios.get(`/job-order`, {
        params: {
            driverId,
            limit: 5
        }
    });
    
    const allJobs: JobOrder[] = response.data?.data || [];
    const activeJobs = Array.isArray(allJobs) ? allJobs.filter(j => j?.status !== 'COMPLETED' && j?.status !== 'CANCELLED') : [];
    
    return activeJobs;
};

export const acceptJob = async (jobId: string) => {
    return await axios.patch(`/job-order/${jobId}/accept`);
};

export const updateJobStatus = async (jobId: string, status: string) => {
    return await axios.put(`/job-order/${jobId}`, {
        status
    });
};
