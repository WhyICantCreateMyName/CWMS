using System;

namespace CWMS_API.Models;

public partial class ContainerEir
{
    public int Id { get; set; }

    public string IsoCode { get; set; } = null!;

    public string? Description { get; set; }

    public string DamageType { get; set; } = null!;

    public string? ImageUrl { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public virtual Container Container { get; set; } = null!;
}
