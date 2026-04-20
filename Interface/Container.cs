namespace CWMS_API.Interface
{
    public class Container
    {
        public long TotalCount { get; set; }
        public string IsoCode { get; set; } = string.Empty;
        public string SizeType { get; set; } = string.Empty;
        public decimal TareWeight { get; set; }
        public decimal MaxPayload { get; set; }
        public string? State { get; set; }
        public string Status { get; set; } = string.Empty;
    }
}
