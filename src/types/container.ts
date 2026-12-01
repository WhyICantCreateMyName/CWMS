import { QueryParams } from ".";

export interface Container {
  totalCount: number;
  isoCode: string;
  sizeType: string;
  tareWeight: number;
  maxPayload: number;
  status: string;
}

export interface CreateContainer {
  isoCode: string;
  sizeType: string;
  weight: number;
  maxPayload: number;
}

export interface UpdateContainer {
  sizeType?: string;
  weight?: number;
  maxPayload?: number;
  status?: string;
}

export interface ContainerQueryParams extends QueryParams {}
