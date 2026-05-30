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

    public string Email { get; set; } = null!;

    public DateTime? CreateAt { get; set; }

    public string? Status { get; set; }
    public string? DeviceToken { get; set; }

    public virtual Role Role { get; set; } = null!;

    // Tài xế nội bộ trỏ vào User thông qua bảng drivers (drivers.user_id → users)
    public virtual Driver? DriverProfile { get; set; }
}
