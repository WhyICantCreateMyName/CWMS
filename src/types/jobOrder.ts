import { Container } from './container';
import { User } from './user';
import { Vehicle } from './vehicle';
import { Contract } from './contract';
import { Block } from './block';
import { QueryParams } from '.';

export interface OccupiedPos {
  bay: number;
  row: number;
  tier: number;
}

export interface JobOrder {
  jobId: string;
  jobType: string;
  status: string;
  ePodUrl?: string;
  completedAt?: string | Date;
  container?: Container;
  driver?: User;
  vehicle?: Vehicle;
  yardId?: number;
  block?: Block;
  cargoWeight?: number;
  occupiedPos?: string;
  contract?: Contract;
  isReefer?: boolean;
  typeId?: number;
  startLat?: number;
  startLng?: number;
  startName?: string;
  endLat?: number;
  endLng?: number;
  endName?: string;
  routeGeometry?: string;
  storageDeadline?: string;
}

export interface CreateJobOrder {
  isoCode: string;
  driverId?: string | null;
  vehicleId?: number | null;
  jobType: string;
  sizeType?: string;
  maxPayload?: number;
  cargoWeight?: number;
  yardId?: number;
  blockId?: number;
  contractId?: string;
  isReefer?: boolean;
  typeId?: number;
  startLat?: number;
  startLng?: number;
  startName?: string;
  endLat?: number;
  endLng?: number;
  endName?: string;
  routeGeometry?: string;
  storageDeadline?: string;
}

export interface UpdateJobOrder {
  isoCode?: string;
  driverId?: string | null;
  vehicleId?: number | null;
  jobType?: string;
  status?: string;
  ePodUrl?: string;
  typeId?: number;
  startLat?: number;
  startLng?: number;
  startName?: string;
  endLat?: number;
  endLng?: number;
  endName?: string;
  routeGeometry?: string;
  storageDeadline?: string;
}

export interface JobOrderQueryParams extends QueryParams {
  isoCode?: string;
  driverId?: string;
  blockId?: number;
}