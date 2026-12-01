import constants from '@/constants';
import { QueryParams, VehicleInterface } from '@/types';
import axios from './axios';

export const getVehicles = async (queryParams: QueryParams) => {
    let query = '/vehicle?';
    if (queryParams.page) query += `page=${queryParams.page}&`;
    if (queryParams.keyword) query += `keyword=${queryParams.keyword}&`;
    if (queryParams.status) query += `status=${queryParams.status}&`;
    query += `limit=${queryParams.limit || constants.limit}`;

    return await axios({
        method: 'GET',
        url: query,
    });
};

export const getVehicleById = async (vehicleId: number) => {
    return await axios({
        method: 'GET',
        url: `/vehicle/${vehicleId}`,
    });
};

export const createVehicle = async (data: VehicleInterface.CreateVehicle) => {
    return await axios({
        method: 'POST',
        url: '/vehicle',
        data,
    });
};

export const updateVehicle = async (vehicleId: number, data: VehicleInterface.UpdateVehicle) => {
    return await axios({
        method: 'PUT',
        url: `/vehicle/${vehicleId}`,
        data,
    });
};

export const deleteVehicle = async (vehicleId: number) => {
    return await axios({
        method: 'DELETE',
        url: `/vehicle/${vehicleId}`,
    });
};
