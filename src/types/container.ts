import { QueryParams } from ".";

export interface Container {
  totalCount: number;
  isoCode: string;
  sizeType: string;
  tareWeight: number;
  maxPayload: number;
  state?: string;
  status: string;
}

export interface CreateContainer {
  isoCode: string;
  sizeType: string;
  weight: number;
  maxPayload: number;
  state?: string;
}

export interface UpdateContainer {
  sizeType?: string;
  weight?: number;
  maxPayload?: number;
  state?: string;
  status?: string;
}

export interface ContainerQueryParams extends QueryParams {
  state?: string;
}
