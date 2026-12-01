import constants from '@/constants';
import { CustomerInterface } from '@/types';
import axios from './axios';

export const getCustomers = async (queryParams: CustomerInterface.CustomerQueryParams) => {
    let query = '/customer?';
    if (queryParams.page) query += `page=${queryParams.page}&`;
    if (queryParams.keyword) query += `keyword=${queryParams.keyword}&`;
    if (queryParams.status) query += `status=${queryParams.status}&`;
    query += `limit=${queryParams.limit || constants.limit}`;

    return await axios({
        method: 'GET',
        url: query,
    });
};

export const getCustomerById = async (id: string) => {
    return await axios({
        method: 'GET',
        url: `/customer/${id}`,
    });
};

export const createCustomer = async (data: CustomerInterface.CreateCustomer) => {
    return await axios({
        method: 'POST',
        url: '/customer',
        data,
    });
};

export const updateCustomer = async (id: string, data: CustomerInterface.UpdateCustomer) => {
    return await axios({
        method: 'PUT',
        url: `/customer/${id}`,
        data,
    });
};

export const deleteCustomer = async (id: string) => {
    return await axios({
        method: 'DELETE',
        url: `/customer/${id}`,
    });
};
