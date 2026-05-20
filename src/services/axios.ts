import Axios from 'axios';
import constants from '@/constants';

const axios = Axios.create({
    baseURL: constants.url.api.core.production,
    timeout: 10000,
    validateStatus: (status) => status >= 200 && status <= 409,
    withCredentials: true,
});
axios.interceptors.request.use(
    async (config) => {
        config.headers.platform = 'web';

        return config;
    },
    (error) => {
        console.log('Request error:', error);
        return Promise.reject(error);
    }
);

export default axios;