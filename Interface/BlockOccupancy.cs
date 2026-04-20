namespace CWMS_API.Interface
{
    /// <summary>
    /// Raw data trả về từ fn_get_blocks_occupancy — dùng nội bộ để map từ DB.
    /// </summary>
    public class BlockOccupancyRaw
    {
        public int BlockId { get; set; }
        public string BlockName { get; set; } = string.Empty;
        public int YardId { get; set; }
        public string Status { get; set; } = string.Empty;
        public int MaxBays { get; set; }
        public int MaxRows { get; set; }
        public int MaxTiers { get; set; }

        /// <summary>
        /// JSON array of disabled exception zones:
        /// [{ "FromBay":1,"ToBay":2,"FromRow":1,"ToRow":2,"FromTier":1,"ToTier":2 }, ...]
        /// </summary>
        public string DisabledExceptions { get; set; } = "[]";

        /// <summary>
        /// JSON array of container count groups by size_type:
        /// [{ "SizeType":"20DC","Count":5 }, { "SizeType":"40HC","Count":3 }, ...]
        /// </summary>
        public string ContainerCounts { get; set; } = "[]";
    }

    /// <summary>
    /// Một vùng exception bị DISABLED trong block.
    /// </summary>
    public class DisabledZone
    {
        public int FromBay { get; set; }
        public int ToBay { get; set; }
        public int FromRow { get; set; }
        public int ToRow { get; set; }
        public int FromTier { get; set; }
        public int ToTier { get; set; }

        /// <summary>Tổng số slot bị disabled trong vùng này.</summary>
        public int SlotCount =>
            (ToBay - FromBay + 1) * (ToRow - FromRow + 1) * (ToTier - FromTier + 1);
    }

    /// <summary>
    /// Số container theo loại size_type đang IN_YARD trong block.
    /// </summary>
    public class ContainerCountBySize
    {
        public string SizeType { get; set; } = string.Empty;
        public long Count { get; set; }
    }

    /// <summary>
    /// Kết quả tính toán occupancy sau khi backend xử lý — trả về client.
    /// </summary>
    public class BlockOccupancy
    {
        public int BlockId { get; set; }
        public string BlockName { get; set; } = string.Empty;
        public int YardId { get; set; }
        public string Status { get; set; } = string.Empty;
        public int MaxBays { get; set; }
        public int MaxRows { get; set; }
        public int MaxTiers { get; set; }

        /// <summary>Tổng slot khả dụng (đã trừ các DISABLED zone).</summary>
        public long TotalSlots { get; set; }

        /// <summary>Tổng capacity tính theo TEU (mỗi slot = 1 TEU chuẩn 20ft).</summary>
        public long CapacityTeu { get; set; }

        /// <summary>TEU đang chiếm dụng (20ft=1 TEU, 40ft+=2 TEU).</summary>
        public long OccupiedTeu { get; set; }

        /// <summary>Tỷ lệ lấp đầy (%) = OccupiedTeu / CapacityTeu * 100.</summary>
        public decimal OccupancyRate { get; set; }

        /// <summary>Chi tiết container theo từng loại kích cỡ.</summary>
        public List<ContainerCountBySize> ContainerCounts { get; set; } = new();
    }
}
