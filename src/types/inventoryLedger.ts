import { QueryParams } from ".";

export interface InventoryLedger {
  ledgerId: string;
  isoCode: string;
  blockId: number;
  typeId?: number;
  gateInTime: string | Date;
  gateOutTime?: string | Date;
  status: string;
  blockedBay?: number;
  occupiedPos?: string;
  contractId: string;
}

export interface CreateInventoryLedger {
  isoCode: string;
  blockId: number;
  typeId: number;
  gateInTime: string | Date;
  status: string;
  contractId: string;
}

export interface UpdateInventoryLedger {
  ledgerId: string;
  isoCode: string;
  blockId: number;
  typeId: number;
  gateInTime: string | Date;
  gateOutTime?: string | Date;
  status: string;
  blockedBay?: number;
  occupiedPos?: string;
  contractId: string;
}

export interface InventoryLedgerQueryParams extends QueryParams {
  isoCode?: string;
  blockId?: number;
}
