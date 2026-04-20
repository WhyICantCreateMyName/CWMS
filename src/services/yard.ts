import constants from '@/constants';
import { QueryParams, YardInterface } from '@/types';
import axios from './axios';

export const getYards = async (queryParams: QueryParams) => {
    let query = '/yard?';
    if (queryParams.page) query += `page=${queryParams.page}&`;
    if (queryParams.keyword) query += `keyword=${queryParams.keyword}&`;
    if (queryParams.status) query += `status=${queryParams.status}&`;
    query += `limit=${constants.limit}`;

    return await axios({
        method: 'GET',
        url: query,
    });
};

export const getYardById = async (yardId: number) => {
    return await axios({
        method: 'GET',
        url: `/yard/${yardId}`,
    });
};

export const createYard = async (data: YardInterface.CreateYard) => {
    const formData = new FormData();

    formData.append('yardName', data.yardName);
    data.address && formData.append('address', data.address);
    data._2dMap && formData.append('_2dMap', data._2dMap);

    return await axios({
        method: 'POST',
        url: '/yard',
        data: formData,
    });
};

export const updateYard = async (yardId: number, data: YardInterface.UpdateYard) => {
    const formData = new FormData();

    data.yardName && formData.append('yardName', data.yardName);
    data.address && formData.append('address', data.address);
    data._2dMap && formData.append('_2dMap', data._2dMap);
    data.status && formData.append('status', data.status);


    return await axios({
        method: 'PUT',
        url: `/yard/${yardId}`,
        data: formData,
    });
};

export const deleteYard = async (yardId: number) => {
    return await axios({
        method: 'DELETE',
        url: `/yard/${yardId}`,
    });
};
