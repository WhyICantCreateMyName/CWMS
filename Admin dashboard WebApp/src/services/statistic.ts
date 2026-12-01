import axios from './axios';

export const getRevenueStatistics = async (startDate?: string, endDate?: string) => {
    let url = "/statistic/revenue";
    const params = [];
    if (startDate) params.push(`startDate=${startDate}`);
    if (endDate) params.push(`endDate=${endDate}`);
    if (params.length > 0) {
        url += "?" + params.join("&");
    }
    
    return await axios({
        method: 'GET',
        url,
    });
};

export const getJobOrderStatistics = async () => {
    return await axios({
        method: 'GET',
        url: "/statistic/job-order",
    });
};
