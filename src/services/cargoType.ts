import constants from '@/constants';
import { QueryParams, CargoTypeInterface } from '@/types';
import axios from './axios';

export const getCargoTypes = async (queryParams: QueryParams) => {
    let query = `/cargo-type?`;
    if (queryParams.page) query += `page=${queryParams.page}&`;
    if (queryParams.keyword) query += `keyword=${queryParams.keyword}&`;
    if (queryParams.status) query += `status=${queryParams.status}&`;
    query += `limit=${queryParams.limit || constants.limit}`;

    return await axios({
        method: 'GET',
        url: query,
    });
};

export const getCargoTypeById = async (typeId: number) => {
    return await axios({
        method: 'GET',
        url: `/cargo-type/${typeId}`,
    });
};

export const createCargoType = async (data: CargoTypeInterface.CreateCargoType) => {
    return await axios({
        method: 'POST',
        url: '/cargo-type',
        data,
    });
};

export const updateCargoType = async (data: CargoTypeInterface.UpdateCargoType) => {
    const { typeId, ...rest } = data;
    return await axios({
        method: 'PUT',
        url: `/cargo-type/${typeId}`,
        data: rest,
    });
};

export const deleteCargoType = async (typeId: number) => {
    return await axios({
        method: 'DELETE',
        url: `/cargo-type/${typeId}`,
    });
};
