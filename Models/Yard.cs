namespace CWMS_API.Models
{
    public class Yard
    {
        public long TotalCount { get; set; }
        public int YardId { get; set; }
        public string YardName { get; set; } = string.Empty;
        public string? Address { get; set; }
        public string Status { get; set; } = string.Empty;
    }
}