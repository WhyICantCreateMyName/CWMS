export interface Vehicle {
  totalCount: number;
  vehicleId: number;
  licensePlate: string;
  vehicleType: string;
  isInternal: boolean;
  status: string;
  driverId?: string;
  driver?: {
    userId: string;
    fullName: string;
    email: string;
    phone?: string;
  };
}

export interface CreateVehicle {
  licensePlate: string;
  vehicleType: string;
  isInternal: boolean;
  driverId?: string;
}

export interface UpdateVehicle {
  licensePlate?: string;
  vehicleType?: string;
  isInternal?: boolean;
  status?: string;
  driverId?: string;
}
