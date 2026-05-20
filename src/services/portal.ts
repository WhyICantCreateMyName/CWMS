import axios from "./axios";

export const sendOtp = async (email: string) => {
    return await axios({
        method: "GET",
        url: `/auth/portal/send-otp?email=${encodeURIComponent(email)}`,
    });
};

export const verifyOtp = async (email: string, otp: string) => {
    return await axios({
        method: "POST",
        url: "/auth/portal/verify-otp",
        data: { email, otp },
    });
};

export const getUnpaidInvoices = async () => {
    return await axios({
        method: "GET",
        url: "/invoice/portal/unpaid",
    });
};

export const createGroupPaymentUrl = async (invoiceIds: string[]) => {
    return await axios({
        method: "POST",
        url: "/invoice/payment/group-url",
        data: { invoiceIds },
    });
};
