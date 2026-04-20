import constants from '@/constants';
import { QueryParams, ContractInterface } from '@/types';
import axios from './axios';

interface ContractQueryParams extends QueryParams {
    customerId?: string;
}

export const getContracts = async (queryParams: ContractQueryParams) => {
    let query = '/contract?';
    if (queryParams.page) query += `page=${queryParams.page}&`;
    if (queryParams.keyword) query += `keyword=${queryParams.keyword}&`;
    if (queryParams.customerId) query += `customerId=${queryParams.customerId}&`;
    if (queryParams.status) query += `status=${queryParams.status}&`;
    query += `limit=${constants.limit}`;

    return await axios({
        method: 'GET',
        url: query,
    });
};

export const getContractById = async (contractId: string) => {
    return await axios({
        method: 'GET',
        url: `/contract/${contractId}`,
    });
};

export const createContract = async (data: ContractInterface.CreateContract) => {
    return await axios({
        method: 'POST',
        url: '/contract',
        data,
    });
};

export const updateContract = async (contractId: string, data: ContractInterface.UpdateContract) => {
    return await axios({
        method: 'PUT',
        url: `/contract/${contractId}`,
        data,
    });
};

export const deleteContract = async (contractId: string) => {
    return await axios({
        method: 'DELETE',
        url: `/contract/${contractId}`,
    });
};
