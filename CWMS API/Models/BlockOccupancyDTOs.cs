using System.Collections.Generic;

namespace CWMS_API.Models
{
    // Số lượng container theo từng loại kích cỡ (dùng trong thống kê occupancy)
    public class ContainerCountBySize
    {
        public string SizeType { get; set; } = string.Empty;
        public long Count { get; set; }
    }

    // Kết quả occupancy đã tính toán cho một block
    public class BlockOccupancy
    {
        public int BlockId { get; set; }
        public string BlockName { get; set; } = string.Empty;
        public int YardId { get; set; }
        public string Status { get; set; } = string.Empty;
        public int MaxBays { get; set; }
        public int MaxRows { get; set; }
        public int MaxTiers { get; set; }
        public long TotalSlots { get; set; }
        public decimal PreferredSizeTeu { get; set; }
        public long CapacityTeu { get; set; }
        public long OccupiedTeu { get; set; }
        public decimal OccupancyRate { get; set; }
        public List<ContainerCountBySize> ContainerCounts { get; set; } = new();
    }
}
