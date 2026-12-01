using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;

namespace CWMS_API.Models;

public partial class InventoryLedger
{
    public Guid LedgerId { get; set; }

    public bool IsReefer { get; set; }
    public short? TypeId { get; set; }
    public virtual CargoType? Type { get; set; }

    private Guid? _jobId;
    [NotMapped]
    public Guid? JobId 
    { 
        get => _jobId ?? LedgerDetails?.OrderBy(d => d.StartTime).FirstOrDefault()?.JobId; 
        set => _jobId = value; 
    }

    public DateTime GateInTime { get; set; }

    public DateTime? GateOutTime { get; set; }

    public string Status { get; set; } = null!;

    public Guid ContractId { get; set; }

    public decimal CargoWeight { get; set; }

    public string IsoCode { get; set; } = null!;

    public virtual Contract Contract { get; set; } = null!;

    public virtual Container IsoCodeNavigation { get; set; } = null!;

    public DateTime? StorageDeadline { get; set; }

    public virtual ICollection<InventoryLedgerDetail> LedgerDetails { get; set; } = new List<InventoryLedgerDetail>();

    private int? _blockId;
    [NotMapped]
    public int BlockId 
    { 
        get => _blockId ?? LedgerDetails?.FirstOrDefault(d => d.EndTime == null)?.BlockId ?? 0; 
        set => _blockId = value; 
    }

    private int? _yardId;
    [NotMapped]
    public int? YardId 
    { 
        get => _yardId ?? LedgerDetails?.FirstOrDefault(d => d.EndTime == null)?.Block?.YardId; 
        set => _yardId = value; 
    }

    private string? _occupiedPos;
    [NotMapped]
    public string? OccupiedPos 
    { 
        get => _occupiedPos ?? LedgerDetails?.FirstOrDefault(d => d.EndTime == null)?.OccupiedPos; 
        set => _occupiedPos = value; 
    }

    private bool? _blockedAround;
    [NotMapped]
    public bool BlockedAround 
    { 
        get => _blockedAround ?? LedgerDetails?.FirstOrDefault(d => d.EndTime == null)?.BlockedAround ?? false; 
        set => _blockedAround = value; 
    }

    [NotMapped]
    public virtual Block? Block => LedgerDetails?.FirstOrDefault(d => d.EndTime == null)?.Block;

    [NotMapped]
    public virtual Yard? Yard => LedgerDetails?.FirstOrDefault(d => d.EndTime == null)?.Block?.Yard;
}
