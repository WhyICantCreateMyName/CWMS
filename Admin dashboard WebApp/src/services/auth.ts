import axios from "./axios";

export const login = async (username: string, password: string) => {
    return await axios({
        method: 'POST',
        url: '/auth',
        data: { username, password },
    });
}

export const logout = async () => {
    return await axios({
        method: 'POST',
        url: '/auth/logout',
    });
}

export const getInfo = async () => {
    return await axios({
        method: 'GET',
        url: '/auth/info',
    });
}