// Thông tin một vùng bị vô hiệu hóa (DISABLED) trong block
export interface DisabledZone {
  fromBay: number;
  toBay: number;
  fromRow: number;
  toRow: number;
  fromTier: number;
  toTier: number;
}

// Số lượng container theo từng loại kích cỡ
export interface ContainerCountBySize {
  sizeType: string;
  count: number;
}

// Kết quả occupancy được tính toán từ backend
export interface BlockOccupancy {
  blockId: number;
  blockName: string;
  yardId: number;
  status: string;
  maxBays: number;
  maxRows: number;
  maxTiers: number;
  totalSlots: number;
  capacityTeu: number;
  occupiedTeu: number;
  occupancyRate: number;          // 0 – 100 (%)
  containerCounts: ContainerCountBySize[];
}
