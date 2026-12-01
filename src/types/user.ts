export interface User {
    userId: string;
    username: string;
    fullName: string;
    roleId: number;
    phone?: string;
    licenseClass?: string;
    email: string;
    status?: string;
    createAt?: string;
    role?: {
        roleId: number;
        roleName: string;
    };
    driverInfo?: {
        driverId: string;
        isInternal: boolean;
        userId?: string;
        fullName?: string;
        phone?: string;
        idNumber?: string;
        vehicleId?: number;
    }
}

export interface LoginRequest {
    username: string;
    password: string; // Khớp với AuthController.LoginRequest
    deviceToken?: string;
}

export interface UserResponse {
    message: string;
    token?: string;
    user: User;
}
