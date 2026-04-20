using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class User
{
    public Guid UserId { get; set; }

    public string Username { get; set; } = null!;

    public string PasswordHash { get; set; } = null!;

    public short RoleId { get; set; }

    public string FullName { get; set; } = null!;

    public string? Phone { get; set; }

    public string? LicenseClass { get; set; }

    public string Email { get; set; } = null!;

    public DateTime? CreateAt { get; set; }

    public string? Status { get; set; }
    public string? DeviceToken { get; set; }

    public virtual ICollection<JobOrder> JobOrders { get; set; } = new List<JobOrder>();

    public virtual Role Role { get; set; } = null!;
}
