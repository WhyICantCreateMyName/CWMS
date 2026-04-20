namespace CWMS_API.Interface
{
    public class InvoiceLine
    {
        public Guid LineId { get; set; }
        public Guid InvoiceId { get; set; }
        public Guid? LedgerId { get; set; }
        public string IsoCode { get; set; } = string.Empty;
        public string ChargeType { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal TotalPrice { get; set; }
    }
}
