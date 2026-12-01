import Axios from 'axios';
import constants from '@/constants';

const axios = Axios.create({
    // Use production/ngrok by default for easier testing on physical devices/emulators
    baseURL: constants.url.api.core.production,
    timeout: 10000,
    validateStatus: (status) => status >= 200 && status <= 409,
    withCredentials: true,
});

axios.interceptors.request.use(
    async (config) => {
        // Driver App platform is mobile
        config.headers.platform = 'mobile';
        return config;
    },
    (error) => {
        console.log('Request error:', error);
        return Promise.reject(error);
    }
);

export default axios;
