import { QueryParams } from ".";

export interface Customer {
  totalCount: number;
  customerId: string;
  email?: string;
  phone?: string;
  companyName: string;
  taxCode?: string;
  status: string;
}

export interface CreateCustomer {
  email?: string;
  phone?: string;
  companyName: string;
  taxCode?: string;
}

export interface UpdateCustomer {
  email?: string;
  phone?: string;
  companyName?: string;
  taxCode?: string;
  status?: string;
}

export interface CustomerQueryParams extends QueryParams {
  status?: string;
}