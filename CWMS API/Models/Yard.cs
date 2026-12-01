using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class Yard
{
    public int YardId { get; set; }

    public string YardName { get; set; } = null!;

    public string Address { get; set; } = null!;

    public string? Status { get; set; }

    public string? Relative2dMapUrl { get; set; }

    public decimal? Latitude { get; set; }

    public decimal? Longitude { get; set; }

    public virtual ICollection<Block> Blocks { get; set; } = new List<Block>();
}
