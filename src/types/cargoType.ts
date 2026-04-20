export interface CargoType {
  totalCount: number;
  typeId: number;
  typeName: string;
  status: string;
}

export interface CreateCargoType {
  typeName: string;
}

export interface UpdateCargoType {
  typeId: number;
  typeName?: string;
  status?: string;
}
