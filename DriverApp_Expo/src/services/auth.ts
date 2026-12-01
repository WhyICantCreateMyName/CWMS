import { LoginRequest } from '@/types';
import axios from '@/services/axios';

export const signIn = async (data: LoginRequest) => {

    const response = await axios({
        method: 'POST',
        url: '/auth',
        data,
    });

    console.log(response)

    return response;
};

export const getMe = async () => {
    return await axios({
        method: 'GET',
        url: '/auth/info',
    });
};
