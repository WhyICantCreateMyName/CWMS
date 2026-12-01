export interface JobInfo {
    jobId: string;
    jobType: string;
    isoCode: string;
    cargoWeight: number | null;
    isReefer: boolean;
    container: { isoCode: string; sizeType: string; maxPayload: number } | null;
    companyName: string | null;
    yardName: string | null;
    verificationCode?: string;
    status: string;
    driver?: {
        fullName: string;
        phone: string;
        idNumber: string;
        licensePlate: string;
        vehicleType: string;
    } | null;
}

export type Step = "loading" | "error" | "form" | "success";

export interface AuthorizeFormData {
    fullName: string;
    phone: string;
    idNumber: string;
    licensePlate: string;
    vehicleType: string;
}
