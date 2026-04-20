namespace CWMS_API.Interface
{
    public class Contract
    {
        public long TotalCount { get; set; }
        public Guid ContractId { get; set; }
        public string ContractNumber { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public decimal Lolo20ftFee { get; set; }
        public decimal Lolo40ftFee { get; set; }
        public decimal Lolo45ftFee { get; set; }
        public int FreeDays { get; set; }
        public int Tier1MaxDay { get; set; }
        public decimal Tier1Fee { get; set; }
        public int Tier2MaxDay { get; set; }
        public decimal Tier2Fee { get; set; }
        public decimal Tier3Fee { get; set; }
        public decimal ReeferPowerFee { get; set; }
        public string Status { get; set; } = string.Empty;
        public Customer? Customer { get; set; }
        public DateTime CreateAt { get; set; }
    }
}
