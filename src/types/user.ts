import { QueryParams } from '.';
import { Role } from './role';

export interface User {
  totalCount: number;
  userId: string;
  username: string;
  passwordHash: string;
  roleId: number;
  fullName: string;
  phone?: string;
  licenseClass?: string;
  email: string;
  status: string;
  createAt: string | Date;
  role?: Role;
  vehicle?: Vehicle;
  driver?: Driver;
  driverInfo?: Driver;
}

export interface Driver {
  driverId: string;
  isInternal: boolean;
  userId?: string;
  fullName?: string;
  phone?: string;
  idNumber?: string;
  vehicleId?: number;
}

export interface Vehicle {
  vehicleId: number;
  licensePlate: string;
  vehicleType: string;
}

export interface Register {
  username: string;
  password: string;
  fullName: string;
  email: string;
  roleId: number;
  phone?: string;
  licenseClass?: string;
}

export interface UpdateUser {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  licenseClass?: string;
  status?: string;
  roleId?: number;
}

export interface UserQueryParams extends QueryParams {
  roleId?: number;
  hasVehicle?: boolean;
}