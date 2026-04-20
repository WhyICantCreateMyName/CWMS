export interface Block {
  blockId: number;
  blockName: string;
  defaultStackWeightLimit: number;
  yardId: number;
  status: string;
  maxRows: number;
  maxBays: number;
  maxTiers: number;
  position?: number[];
  preferredSizeTeu: number;
  blockExceptions: BlockException[];
}

export interface CreateBlock {
  blockName: string;
  defaultStackWeightLimit: number;
  yardId: number;
  maxBays: number;
  maxRows: number;
  maxTiers: number;
  position?: number[];
  preferredSizeTeu: number;
  typeId?: number;
  shape?: string[][][];
  blockExceptions?: BlockException[];
}

export interface UpdateBlock {
  blockName?: string;
  defaultStackWeightLimit?: number;
  yardId?: number;
  maxBays?: number;
  maxRows?: number;
  maxTiers?: number;
  position?: number[];
  preferredSizeTeu?: number;
  typeId?: number;
  shape?: string[][][];
  status?: string;
  blockExceptions?: BlockException[];
}


export interface BlockException {
  fromBay: number;
  toBay: number;
  fromRow: number;
  toRow: number;
  fromTier: number;
  toTier: number;
  weightLimitOverride?: number;
  type: string;
}
