import constants from '@/constants';
import { QueryParams, JobOrderInterface } from '@/types';
import axios from './axios';

interface JobOrderQueryParams extends QueryParams {
    isoCode?: string;
    driverId?: string;
}

export const getJobOrders = async (queryParams: JobOrderQueryParams) => {
    let query = '/job-order?';
    if (queryParams.page) query += `page=${queryParams.page}&`;
    if (queryParams.keyword) query += `keyword=${queryParams.keyword}&`;
    if (queryParams.isoCode) query += `isoCode=${queryParams.isoCode}&`;
    if (queryParams.driverId) query += `driverId=${queryParams.driverId}&`;
    if (queryParams.status) query += `status=${queryParams.status}&`;
    query += `limit=${constants.limit}`;

    return await axios({
        method: 'GET',
        url: query,
    });
};

export const getJobOrderById = async (jobId: string) => {
    return await axios({
        method: 'GET',
        url: `/job-order/${jobId}`,
    });
};

export const createJobOrder = async (data: JobOrderInterface.CreateJobOrder) => {
    return await axios({
        method: 'POST',
        url: '/job-order',
        data,
    });
};

export const updateJobOrder = async (jobId: string, data: JobOrderInterface.UpdateJobOrder) => {
    return await axios({
        method: 'PUT',
        url: `/job-order/${jobId}`,
        data,
    });
};

export const deleteJobOrder = async (jobId: string) => {
    return await axios({
        method: 'DELETE',
        url: `/job-order/${jobId}`,
    });
};
