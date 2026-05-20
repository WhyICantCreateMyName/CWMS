import axios from './axios';

export const verifyContainer = async (isoCode: string) => {
    return await axios({
        method: 'GET',
        url: `/gate/verify-container/${isoCode}`,
    });
};

export const gateCheckIn = async (jobId: string, data: { sealNo: string; licensePlate: string }) => {
    return await axios({
        method: 'POST',
        url: `/gate/check-in`,
        data: { jobId, ...data }
    });
};

export const gateCheckOut = async (jobId: string) => {
    return await axios({
        method: 'POST',
        url: `/gate/check-out`,
        data: { jobId }
    });
};
export const verifyCode = async (code: string) => {
    return await axios({
        method: 'POST',
        url: `/gate/verify-code`,
        data: { code }
    });
};

export const pairIotDevice = async (macAddress: string, containerIsoCode: string) => {
    return await axios({
        method: 'POST',
        url: `/iot-device/action/pair`,
        data: { macAddress, containerIsoCode }
    });
};
