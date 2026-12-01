import constants from '@/constants';
import { QueryParams, IotDeviceInterface } from '@/types';
import axios from './axios';

export const getIotDevices = async (queryParams: QueryParams) => {
    let query = '/iot-device?';
    if (queryParams.page) query += `page=${queryParams.page}&`;
    if (queryParams.keyword) query += `keyword=${queryParams.keyword}&`;
    if (queryParams.status) query += `status=${queryParams.status}&`;
    query += `limit=${queryParams.limit || constants.limit}`;

    return await axios({
        method: 'GET',
        url: query,
    });
};

export const getIotDeviceByMac = async (macAddress: string) => {
    return await axios({
        method: 'GET',
        url: `/iot-device/${macAddress}`,
    });
};

export const createIotDevice = async (data: IotDeviceInterface.CreateIotDevice) => {
    return await axios({
        method: 'POST',
        url: '/iot-device',
        data,
    });
};

export const updateIotDevice = async (macAddress: string, data: IotDeviceInterface.UpdateIotDevice) => {
    return await axios({
        method: 'PUT',
        url: `/iot-device/${macAddress}`,
        data,
    });
};

export const deleteIotDevice = async (macAddress: string) => {
    return await axios({
        method: 'DELETE',
        url: `/iot-device/${macAddress}`,
    });
};

export const pairIotDevice = async (data: IotDeviceInterface.PairIotDevice) => {
    return await axios({
        method: 'POST',
        url: `/iot-device/action/pair`,
        data,
    });
};

export const wakeIotDevice = async (macAddress: string) => {
    return await axios({
        method: 'POST',
        url: `/iot-device/${macAddress}/wake`,
    });
};

export const sleepIotDevice = async (macAddress: string) => {
    return await axios({
        method: 'POST',
        url: `/iot-device/${macAddress}/sleep`,
    });
};

export const identifyIotDevice = async (macAddress: string) => {
    return await axios({
        method: 'POST',
        url: `/iot-device/${macAddress}/identify`,
    });
};

export const updateFirmware = async (macAddresses: string[], file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    macAddresses.forEach(mac => formData.append('macAddresses', mac));

    return await axios({
        method: 'POST',
        url: '/iot-device/update',
        data: formData,
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
};

export const getIotDeviceStatus = async () => {
    return await axios({
        method: 'GET',
        url: '/iot-device/status',
    });
};
