namespace CWMS_API.Interface
{
    public class Block
    {
        public int BlockId { get; set; }
        public string BlockName { get; set; } = string.Empty;
        public decimal WeightLimit { get; set; }
        public int YardId { get; set; }
        public string Status { get; set; } = string.Empty;
        public int MaxRows { get; set; }
        public int MaxBays { get; set; }
        public int MaxTiers { get; set; }
        public int[]? Position { get; set; }
        public string? BlockExceptions { get; set; }
    }
}
