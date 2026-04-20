export interface Vehicle {
  totalCount: number;
  vehicleId: number;
  licensePlate: string;
  vehicleType: string;
  isInternal: boolean;
  status: string;
}

export interface CreateVehicle {
  licensePlate: string;
  vehicleType: string;
  isInternal: boolean;
}

export interface UpdateVehicle {
  licensePlate?: string;
  vehicleType?: string;
  isInternal?: boolean;
  status?: string;
}
