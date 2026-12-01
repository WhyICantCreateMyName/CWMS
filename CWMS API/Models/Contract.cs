using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class Contract
{
    public Guid ContractId { get; set; }

    public Guid CustomerId { get; set; }

    public string ContractNumber { get; set; } = null!;

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public decimal Lolo20ftFee { get; set; }

    public decimal Lolo40ft45ftFee { get; set; }

    public int FreeDays { get; set; }

    public int Tier1MaxDay { get; set; }

    public decimal Tier1Fee { get; set; }

    public int Tier2MaxDay { get; set; }

    public decimal Tier2Fee { get; set; }

    public decimal Tier3Fee { get; set; }

    public decimal ReeferPowerFee { get; set; }

    /// <summary>Phí vận chuyển nội bộ (VNĐ/chuyến) — áp dụng khi Job dùng xe nội bộ</summary>
    public decimal InternalTransportFee { get; set; }

    public string? Status { get; set; }

    public DateTime? CreateAt { get; set; }

    public virtual Customer Customer { get; set; } = null!;

    public virtual ICollection<InventoryLedger> InventoryLedgers { get; set; } = new List<InventoryLedger>();

    public virtual ICollection<Invoice> Invoices { get; set; } = new List<Invoice>();
}
