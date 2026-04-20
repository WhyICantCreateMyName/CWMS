using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class Vehicle
{
    public int VehicleId { get; set; }

    public string LicensePlate { get; set; } = null!;

    public string VehicleType { get; set; } = null!;

    public bool? IsInternal { get; set; }

    public string? Status { get; set; }
    public DateTime CreateAt { get; set; } = DateTime.UtcNow;

    public virtual ICollection<JobOrder> JobOrders { get; set; } = new List<JobOrder>();
}
