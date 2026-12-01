using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class InvoiceLine
{
    public Guid LineId { get; set; }

    public Guid InvoiceId { get; set; }

    public Guid? LedgerId { get; set; }

    public string IsoCode { get; set; } = null!;

    public string ChargeType { get; set; } = null!;

    public string? Description { get; set; }

    public decimal Quantity { get; set; }

    public decimal UnitPrice { get; set; }

    public decimal TotalPrice { get; set; }

    public virtual Invoice Invoice { get; set; } = null!;
}
