import { Container } from './container';
import { User } from './user';
import { Vehicle } from './vehicle';
import { Contract } from './contract';
import { Block } from './block';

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
  occupiedPos?: string | OccupiedPos;
  contract?: Contract;
}

export interface CreateJobOrder {
  isoCode: string;
  driverId?: string;
  vehicleId?: number;
  jobType: string;
  // Extra fields for auto-creating container
  sizeType?: string;
  maxPayload?: number;
  cargoWeight?: number;
  yardId?: number;
  blockId?: number;
  contractId?: string;
}

export interface UpdateJobOrder {
  isoCode?: string;
  driverId?: string;
  vehicleId?: number;
  jobType?: string;
  status?: string;
  ePodUrl?: string;
}
