using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class Block
{
    public int BlockId { get; set; }

    public string BlockName { get; set; } = null!;

    public decimal DefaultStackWeightLimit { get; set; }

    public int YardId { get; set; }

    public string? Status { get; set; }

    public int? MaxRows { get; set; }

    public int? MaxBays { get; set; }

    public int? MaxTiers { get; set; }

    public decimal PreferredSizeTeu { get; set; }

    public List<int>? Position { get; set; }

    public virtual ICollection<InventoryLedger> InventoryLedgers { get; set; } = new List<InventoryLedger>();

    public virtual Yard Yard { get; set; } = null!;
}
