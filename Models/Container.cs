using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class Container
{
    public string IsoCode { get; set; } = null!;

    public string SizeType { get; set; } = null!;

    public decimal MaxPayload { get; set; }

    public string? State { get; set; }

    public string? Status { get; set; }
    public DateTime CreateAt { get; set; } = DateTime.UtcNow;

    public decimal TareWeight { get; set; }

    public virtual ICollection<InventoryLedger> InventoryLedgers { get; set; } = new List<InventoryLedger>();

    public virtual ICollection<JobOrder> JobOrders { get; set; } = new List<JobOrder>();
}
