import constants from '@/constants';
import { QueryParams, UserInterface } from '@/types';
import axios from './axios';


export const createUser = async (data: UserInterface.Register) => {
    return await axios({
        method: 'POST',
        url: '/user/register',
        data,
    });
};

export const getUsers = async (queryParams: UserInterface.UserQueryParams) => {
    let query = '/user?';
    if (queryParams.page) query += `page=${queryParams.page}&`;
    if (queryParams.keyword) query += `keyword=${queryParams.keyword}&`;
    if (queryParams.status) query += `status=${queryParams.status}&`;
    if (queryParams.roleId) query += `roleId=${queryParams.roleId}&`;
    if (queryParams.hasVehicle !== undefined) query += `hasVehicle=${queryParams.hasVehicle}&`;
    query += `limit=${queryParams.limit || constants.limit}`;

    return await axios({
        method: 'GET',
        url: query,
    });
};

export const getUserById = async (userId: string) => {
    return await axios({
        method: 'GET',
        url: `/user/${userId}`,
    });
};

export const updateUser = async (userId: string, data: UserInterface.UpdateUser) => {
    return await axios({
        method: 'PUT',
        url: `/user/${userId}`,
        data,
    });
};

export const deleteUser = async (userId: string) => {
    return await axios({
        method: 'DELETE',
        url: `/user/${userId}`,
    });
};
