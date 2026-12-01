import { BlockInterface } from '@/types';
import axios from './axios';

export const getBlocks = async (yardId: number) => {
    return await axios({
        method: 'GET',
        url: "/block?yardId=" + yardId,
    });
};

export const getBlockById = async (blockId: number) => {
    return await axios({
        method: 'GET',
        url: `/block/${blockId}`,
    });
};

export const getBlockOccupancy = async (blockId: number) => {
    return await axios({
        method: 'GET',
        url: `/block/${blockId}/occupancy`,
    });
};

export const createBlock = async (data: BlockInterface.CreateBlock) => {
    return await axios({
        method: 'POST',
        url: '/block',
        data,
    });
};

export const updateBlock = async (blockId: number, data: BlockInterface.UpdateBlock) => {
    console.log("updateBlock data from api: ", data)
    return await axios({
        method: 'PUT',
        url: `/block/${blockId}`,
        data,
    });
};

export const deleteBlock = async (blockId: number) => {
    return await axios({
        method: 'DELETE',
        url: `/block/${blockId}`,
    });
};

export const getBlockStatistic = async (yardId: number) => {
    return await axios({
        method: 'GET',
        url: `/block/statistic/${yardId}`,
    });
};

export const getBlockTopTierMap = async (blockId: number) => {
    return await axios({
        method: 'GET',
        url: `/block/${blockId}/top-tier-map`,
    });
};
