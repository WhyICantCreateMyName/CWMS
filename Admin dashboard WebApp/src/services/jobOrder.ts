import constants from '@/constants';
import { QueryParams, JobOrderInterface } from '@/types';
import axios from './axios';
import { AuthorizeFormData } from '@/types/authorize';

export const getJobOrders = async (queryParams: JobOrderInterface.JobOrderQueryParams) => {
    let query = '/job-order?';
    if (queryParams.page) query += `page=${queryParams.page}&`;
    if (queryParams.keyword) query += `keyword=${queryParams.keyword}&`;
    if (queryParams.isoCode) query += `isoCode=${queryParams.isoCode}&`;
    if (queryParams.driverId) query += `driverId=${queryParams.driverId}&`;
    if (queryParams.status) query += `status=${queryParams.status}&`;
    query += `limit=${queryParams.limit || constants.limit}`;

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

export const getJobByCode = async (code: string) => {
    return await axios({
        method: "GET",
        url: `/job-order/authorize?code=${encodeURIComponent(code)}`,
    });
};

export const submitAuthorize = async (code: string, form: AuthorizeFormData) => {
    return await axios({
        method: "POST",
        url: "/job-order/authorize",
        data: { code, ...form },
    });
};