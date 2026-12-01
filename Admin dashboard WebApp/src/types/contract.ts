import { QueryParams } from '.';
import { Customer } from './customer';

export interface Contract {
  totalCount: number;
  contractId: string;
  contractNumber: string;
  startDate: string | Date;
  endDate: string | Date;
  lolo20ftFee: number;
  lolo40ftFee: number;
  lolo45ftFee: number;
  freeDays: number;
  tier1MaxDay: number;
  tier1Fee: number;
  tier2MaxDay: number;
  tier2Fee: number;
  tier3Fee: number;
  reeferPowerFee: number;
  internalTransportFee: number;
  status: string;
  customer?: Customer;
  createAt: string | Date;
}

export interface CreateContract {
  customerId: string;
  contractNumber: string;
  startDate: string | Date;
  endDate: string | Date;
  lolo20ftFee: number;
  lolo40ftFee: number;
  lolo45ftFee: number;
  freeDays: number;
  tier1MaxDay: number;
  tier1Fee: number;
  tier2MaxDay: number;
  tier2Fee: number;
  tier3Fee: number;
  reeferPowerFee: number;
  internalTransportFee: number;
}

export interface UpdateContract {
  contractNumber?: string;
  startDate?: string | Date;
  endDate?: string | Date;
  lolo20ftFee?: number;
  lolo40ftFee?: number;
  lolo45ftFee?: number;
  freeDays?: number;
  tier1MaxDay?: number;
  tier1Fee?: number;
  tier2MaxDay?: number;
  tier2Fee?: number;
  tier3Fee?: number;
  reeferPowerFee?: number;
  internalTransportFee?: number;
  status?: string;
}

export interface ContractQueryParams extends QueryParams {
  customerId?: string;
}