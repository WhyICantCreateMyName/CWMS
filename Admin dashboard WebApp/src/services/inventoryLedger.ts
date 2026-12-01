import axios from './axios';
import { InventoryLedgerInterface } from '@/types';
import constants from '@/constants';

export const getInventoryLedgers = async (queryParams: InventoryLedgerInterface.InventoryLedgerQueryParams) => {
    let query = '/inventory-ledger?';
    if (queryParams.page) query += `page=${queryParams.page}&`;
    if (queryParams.keyword) query += `keyword=${queryParams.keyword}&`;
    if (queryParams.status) query += `status=${queryParams.status}&`;
    if (queryParams.isoCode) query += `isoCode=${queryParams.isoCode}&`;
    if (queryParams.blockId) query += `blockId=${queryParams.blockId}&`;
    query += `limit=${queryParams.limit || 1000}`;

    return await axios({
        method: 'GET',
        url: query,
    });
};

export const getInventoryLedgerById = async (id: string) => {
    return await axios({
        method: 'GET',
        url: `/inventory-ledger/${id}`,
    });
};

export const createInventoryLedger = async (data: InventoryLedgerInterface.CreateInventoryLedger) => {
    return await axios({
        method: 'POST',
        url: '/inventory-ledger',
        data,
    });
};

export const updateInventoryLedger = async (id: string, data: InventoryLedgerInterface.UpdateInventoryLedger) => {
    return await axios({
        method: 'PUT',
        url: `/inventory-ledger/${id}`,
        data,
    });
};

export const deleteInventoryLedger = async (id: string) => {
    return await axios({
        method: 'DELETE',
        url: `/inventory-ledger/${id}`,
    });
};

export const getContainerHistory = async (isoCode: string, page: number = 1, limit: number = 10) => {
    return await axios({
        method: 'GET',
        url: `/inventory-ledger/history/${isoCode}?page=${page}&limit=${limit}`,
    });
};
