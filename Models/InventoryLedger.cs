using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class InventoryLedger
{
    public Guid LedgerId { get; set; }

    public int BlockId { get; set; }

    public int? YardId { get; set; }

    public bool IsReefer { get; set; }
    public short? TypeId { get; set; }
    public virtual CargoType? Type { get; set; }

    public Guid? JobId { get; set; }

    public DateTime GateInTime { get; set; }

    public DateTime? GateOutTime { get; set; }

    public string Status { get; set; } = null!;

    /// <summary>true nếu container 45ft+ đã chiếm thêm 2 outer odd bay lân cận (e-3 và e+3)</summary>
    public bool BlockedAround { get; set; }

    public string? OccupiedPos { get; set; }

    public Guid ContractId { get; set; }

    public decimal CargoWeight { get; set; }

    public string IsoCode { get; set; } = null!;

    public virtual Block Block { get; set; } = null!;

    public virtual Yard? Yard { get; set; }

    public virtual Contract Contract { get; set; } = null!;

    public virtual Container IsoCodeNavigation { get; set; } = null!;

    public virtual JobOrder? Job { get; set; }
    public DateTime? StorageDeadline { get; set; }
}
