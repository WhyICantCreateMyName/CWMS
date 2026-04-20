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
