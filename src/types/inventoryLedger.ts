export interface InventoryLedger {
  ledgerId: string;
  isoCode: string;
  blockId: number;
  typeId?: number;
  gateInTime: string | Date;
  gateOutTime?: string | Date;
  status: string;
  blockedBay?: number;
  occupiedPos?: number[][][];
  contractId: string;
}
