export interface CargoType {
  typeId: number;
  type: string;
  status: string;
  minTemperature?: number;
  maxTemperature?: number;
  minHumidity?: number;
  maxHumidity?: number;
}

export interface CreateCargoType {
  type: string;
  minTemperature?: number;
  maxTemperature?: number;
  minHumidity?: number;
  maxHumidity?: number;
}

export interface UpdateCargoType {
  typeId: number;
  type?: string;
  status?: string;
  minTemperature?: number;
  maxTemperature?: number;
  minHumidity?: number;
  maxHumidity?: number;
}

