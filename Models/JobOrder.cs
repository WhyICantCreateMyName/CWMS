using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class JobOrder
{
    public Guid JobId { get; set; }

    public Guid? DriverId { get; set; }

    public int? VehicleId { get; set; }

    public int? YardId { get; set; }

    public int? BlockId { get; set; }

    public string JobType { get; set; } = null!;

    public string? Status { get; set; }

    public string? EPodUrl { get; set; }

    public Guid? ContractId { get; set; }

    public string? VerificationCode { get; set; }
    public string? SealNo { get; set; }

    public decimal? CargoWeight { get; set; }

    public string? OccupiedPos { get; set; }

    public DateTime? CompletedAt { get; set; }
    public DateTime CreateAt { get; set; } = DateTime.UtcNow;

    public string IsoCode { get; set; } = null!;

    public virtual User? Driver { get; set; }

    public virtual Container IsoCodeNavigation { get; set; } = null!;

    public virtual Vehicle? Vehicle { get; set; }

    public virtual Yard? Yard { get; set; }

    public virtual Block? Block { get; set; }

    public virtual Contract? Contract { get; set; }

    public bool IsReefer { get; set; }
    public short? TypeId { get; set; }
    public virtual CargoType? Type { get; set; }

    public decimal? StartLat { get; set; }
    public decimal? StartLng { get; set; }
    public string? StartName { get; set; }
    public decimal? EndLat { get; set; }
    public decimal? EndLng { get; set; }
    public string? EndName { get; set; }
    public string? RouteGeometry { get; set; }
    public DateTime? StorageDeadline { get; set; }
}
