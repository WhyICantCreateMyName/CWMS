namespace CWMS_API.Models
{
    public class Block
    {
        public long TotalCount { get; set; }
        public int BlockId { get; set; }
        public string BlockName { get; set; } = string.Empty;
        public decimal WeightLimit { get; set; }
        public string? Shape { get; set; }
        public string Status { get; set; } = string.Empty;
        public Yard? Yard { get; set; }
        public CargoType? CargoType { get; set; }
    }
}