export interface Yard {
  totalCount: number;
  yardId: number;
  yardName: string;
  address?: string;
  _2dMapUrl: string | null;
  status: string;
}

export interface CreateYard {
  yardName: string;
  address?: string;
  _2dMap: File|null;
}

export interface UpdateYard {
  yardName?: string;
  address?: string;
  status?: string;
  _2dMap: File|null;
}
