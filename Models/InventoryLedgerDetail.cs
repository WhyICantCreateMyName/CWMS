using System;

namespace CWMS_API.Models;

public partial class InventoryLedgerDetail
{
    public Guid DetailId { get; set; }
    public Guid LedgerId { get; set; }
    public int BlockId { get; set; }
    public string? OccupiedPos { get; set; }

    /// <summary>
    /// true nếu container 45ft+ đã chiếm thêm 2 outer odd bay lân cận (e-3 và e+3)
    /// </summary>
    public bool BlockedAround { get; set; }

    public Guid? JobId { get; set; }
    public DateTime StartTime { get; set; } = DateTime.UtcNow;
    public DateTime? EndTime { get; set; }
    public string Status { get; set; } = "ACTIVE"; // "ACTIVE", "MOVED", "EXPORTED"

    public virtual InventoryLedger Ledger { get; set; } = null!;
    public virtual Block Block { get; set; } = null!;
    public virtual JobOrder? Job { get; set; }

    private int? _yardId;
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public int? YardId 
    { 
        get => _yardId ?? Block?.YardId; 
        set => _yardId = value; 
    }

    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public virtual Yard? Yard 
    { 
        get => Block?.Yard; 
        set { }
    }
}
