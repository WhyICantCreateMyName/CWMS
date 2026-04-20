using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class BlockException
{
    public int BlockId { get; set; }

    public int? FromBay { get; set; }

    public int? ToBay { get; set; }

    public int? FromRow { get; set; }

    public int? ToRow { get; set; }

    public int? FromTier { get; set; }

    public int? ToTier { get; set; }

    public decimal? WeightLimitOverride { get; set; }

    public string? Type { get; set; }

    public virtual Block Block { get; set; } = null!;
}
