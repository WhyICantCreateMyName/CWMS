namespace CWMS_API.Interface
{
    public class JobOrder
    {
        public long TotalCount { get; set; }
        public Guid JobId { get; set; }
        public string JobType { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string? EPodUrl { get; set; }
        public DateTime? CompletedAt { get; set; }
        public Container? Container { get; set; }
        public User? Driver { get; set; }
        public Vehicle? Vehicle { get; set; }
    }
}
