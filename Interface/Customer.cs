namespace CWMS_API.Interface
{
    public class Customer
    {
        public long TotalCount { get; set; }
        public Guid CustomerId { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string CompanyName { get; set; } = string.Empty;
        public string? TaxCode { get; set; }
        public string Status { get; set; } = string.Empty;
    }
}
