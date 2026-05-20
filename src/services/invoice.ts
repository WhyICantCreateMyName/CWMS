import constants from '@/constants';
import { InvoiceInterface } from '@/types';
import axios from './axios';

export const getInvoices = async (queryParams: InvoiceInterface.InvoiceQueryParams) => {
    let query = '/invoice?';
    if (queryParams.page) query += `page=${queryParams.page}&`;
    if (queryParams.keyword) query += `keyword=${queryParams.keyword}&`;
    if (queryParams.customerId) query += `customerId=${queryParams.customerId}&`;
    if (queryParams.contractId) query += `contractId=${queryParams.contractId}&`;
    if (queryParams.status) query += `status=${queryParams.status}&`;
    query += `limit=${constants.limit}`;

    return await axios({
        method: 'GET',
        url: query,
    });
};

export const getInvoiceById = async (invoiceId: string) => {
    return await axios({
        method: 'GET',
        url: `/invoice/${invoiceId}`,
    });
};

export const createInvoice = async (data: InvoiceInterface.CreateInvoice) => {
    return await axios({
        method: 'POST',
        url: '/invoice',
        data,
    });
};

export const updateInvoiceStatus = async (invoiceId: string, data: InvoiceInterface.UpdateInvoiceStatus) => {
    return await axios({
        method: 'PUT',
        url: `/invoice/${invoiceId}`,
        data,
    });
};

export const deleteInvoice = async (invoiceId: string) => {
    return await axios({
        method: 'DELETE',
        url: `/invoice/${invoiceId}`,
    });
};

export const getBillingPreview = async (ledgerId: string) => {
    return await axios({
        method: 'GET',
        url: `/invoice/preview/${ledgerId}`,
    });
};
