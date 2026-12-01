export interface Yard {
  totalCount: number;
  yardId: number;
  yardName: string;
  address?: string;
  _2dMapUrl: string | null;
  latitude?: number;
  longitude?: number;
  status: string;
}

export interface CreateYard {
  yardName: string;
  address?: string;
  _2dMap: File|null;
  latitude?: number;
  longitude?: number;
}

export interface UpdateYard {
  yardName?: string;
  address?: string;
  status?: string;
  _2dMap: File|null;
  latitude?: number;
  longitude?: number;
}
