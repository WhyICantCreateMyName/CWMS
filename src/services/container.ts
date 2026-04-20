import constants from '@/constants';
import { QueryParams, ContainerInterface } from '@/types';
import axios from './axios';

interface ContainerQueryParams extends QueryParams {
    state?: string;
}

export const getContainers = async (queryParams: ContainerQueryParams) => {
    let query = '/container?';
    if (queryParams.page) query += `page=${queryParams.page}&`;
    if (queryParams.keyword) query += `keyword=${queryParams.keyword}&`;
    if (queryParams.state) query += `state=${queryParams.state}&`;
    if (queryParams.status) query += `status=${queryParams.status}&`;
    query += `limit=${constants.limit}`;

    return await axios({
        method: 'GET',
        url: query,
    });
};

export const getContainerById = async (isoCode: string) => {
    return await axios({
        method: 'GET',
        url: `/container/${isoCode}`,
    });
};

export const createContainer = async (data: ContainerInterface.CreateContainer) => {
    return await axios({
        method: 'POST',
        url: '/container',
        data,
    });
};

export const updateContainer = async (isoCode: string, data: ContainerInterface.UpdateContainer) => {
    return await axios({
        method: 'PUT',
        url: `/container/${isoCode}`,
        data,
    });
};

export const deleteContainer = async (isoCode: string) => {
    return await axios({
        method: 'DELETE',
        url: `/container/${isoCode}`,
    });
};
