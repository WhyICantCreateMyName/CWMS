import axios from './axios';

export const verifyContainer = async (isoCode: string) => {
    return await axios({
        method: 'GET',
        url: `/gate/verify-container/${isoCode}`,
    });
};

export interface EirItem {
    damageType: string;
    description?: string;
    imageUri?: string;
}

export const gateCheckIn = async (
    jobId: string,
    data: {
        sealNo: string;
        licensePlate: string;
        eirs?: EirItem[];
    }
) => {
    const formData = new FormData();
    formData.append('jobId', jobId);
    formData.append('sealNo', data.sealNo);
    formData.append('licensePlate', data.licensePlate);

    if (data.eirs && data.eirs.length > 0) {
        const eirRequests: any[] = [];
        let imageCounter = 0;

        for (const item of data.eirs) {
            const reqItem: any = {
                damageType: item.damageType,
                description: item.description || '',
                imageIndex: null
            };

            if (item.imageUri) {
                reqItem.imageIndex = imageCounter;
                formData.append('eirImages', {
                    uri: item.imageUri,
                    name: `eir_${imageCounter}.jpg`,
                    type: 'image/jpeg'
                } as any);
                imageCounter++;
            }
            eirRequests.push(reqItem);
        }

        formData.append('eirsJson', JSON.stringify(eirRequests));
    }

    return await axios.post(`/gate/check-in`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
};

export const gateCheckOut = async (
    jobId: string,
    data?: {
        signatureBase64?: string;
        eirs?: EirItem[];
    }
) => {
    const formData = new FormData();
    formData.append('jobId', jobId);

    if (data?.signatureBase64) {
        const res = await fetch(data.signatureBase64);
        const blob = await res.blob();
        formData.append('signature', blob, `${jobId}.png`);
    }

    if (data?.eirs && data.eirs.length > 0) {
        const eirRequests: any[] = [];
        let imageCounter = 0;

        for (const item of data.eirs) {
            const reqItem: any = {
                damageType: item.damageType,
                description: item.description || '',
                imageIndex: null
            };

            if (item.imageUri) {
                reqItem.imageIndex = imageCounter;
                formData.append('eirImages', {
                    uri: item.imageUri,
                    name: `eir_${imageCounter}.jpg`,
                    type: 'image/jpeg'
                } as any);
                imageCounter++;
            }
            eirRequests.push(reqItem);
        }

        formData.append('eirsJson', JSON.stringify(eirRequests));
    }

    return await axios.post(`/gate/check-out`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
};
export const verifyCode = async (code: string, licensePlate: string) => {
    return await axios({
        method: 'POST',
        url: `/gate/verify-code`,
        data: { code, licensePlate }
    });
};

export const pairIotDevice = async (macAddress: string, containerIsoCode: string) => {
    return await axios({
        method: 'POST',
        url: `/iot-device/action/pair`,
        data: { macAddress, containerIsoCode }
    });
};
