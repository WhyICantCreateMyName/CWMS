using System.Collections.Generic;

namespace CWMS_API.Models
{
    public class BlockOccupancyRaw
    {
        public int BlockId { get; set; }
        public string BlockName { get; set; } = string.Empty;
        public int YardId { get; set; }
        public string Status { get; set; } = string.Empty;
        public int MaxBays { get; set; }
        public int MaxRows { get; set; }
        public int MaxTiers { get; set; }
        public string DisabledExceptions { get; set; } = "[]";
        public string ContainerCounts { get; set; } = "[]";
    }

    public class DisabledZone
    {
        public int FromBay { get; set; }
        public int ToBay { get; set; }
        public int FromRow { get; set; }
        public int ToRow { get; set; }
        public int FromTier { get; set; }
        public int ToTier { get; set; }
        public int SlotCount =>
            (ToBay - FromBay + 1) * (ToRow - FromRow + 1) * (ToTier - FromTier + 1);
    }

    public class ContainerCountBySize
    {
        public string SizeType { get; set; } = string.Empty;
        public long Count { get; set; }
    }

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
        public long CapacityTeu { get; set; }
        public long OccupiedTeu { get; set; }
        public decimal OccupancyRate { get; set; }
        public List<ContainerCountBySize> ContainerCounts { get; set; } = new();
    }
}
