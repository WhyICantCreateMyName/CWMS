using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class CargoType
{
    public short TypeId { get; set; }

    public string? Type { get; set; }

    public string? Status { get; set; }

    public DateTime? CreateAt { get; set; }

    public decimal? MinTemperature { get; set; }
    public decimal? MaxTemperature { get; set; }
    public decimal? MinHumidity { get; set; }
    public decimal? MaxHumidity { get; set; }

    public virtual ICollection<InventoryLedger> InventoryLedgers { get; set; } = new List<InventoryLedger>();
    public virtual ICollection<JobOrder> JobOrders { get; set; } = new List<JobOrder>();
}
