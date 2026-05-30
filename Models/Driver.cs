using System;

namespace CWMS_API.Models;

/// <summary>
/// Supertype entity đại diện cho tài xế — nội bộ hoặc bên thứ 3.
/// Mọi tài xế đều được gắn với một xe (vehicle_id) và phải khai báo đầy đủ thông tin.
/// Nếu IsInternal = true: UserId trỏ vào tài khoản hệ thống (users) để đăng nhập.
/// Nếu IsInternal = false: tài xế bên ngoài — khai báo qua trang ủy quyền (FullName, Phone, IdNumber + tạo Vehicle mới).
/// </summary>
public partial class Driver
{
    public Guid DriverId { get; set; }

    /// <summary>true = tài xế nội bộ (có tài khoản), false = tài xế bên thứ 3</summary>
    public bool IsInternal { get; set; }

    // ── Nội bộ ──────────────────────────────────────────────────────
    /// <summary>FK → users. Chỉ có giá trị khi IsInternal = true.</summary>
    public Guid? UserId { get; set; }

    // ── Thông tin cá nhân (bắt buộc với T3, lấy từ User nếu nội bộ) ───────────
    /// <summary>Họ và tên. Chỉ điền khi IsInternal = false (nội bộ ← từ users.full_name).</summary>
    public string? FullName { get; set; }

    /// <summary>Số điện thoại. Chỉ điền khi IsInternal = false.</summary>
    public string? Phone { get; set; }

    /// <summary>Số CCCD / GPLX — xác minh danh tính tài xế T3.</summary>
    public string? IdNumber { get; set; }

    // ── Xe được giao / khai báo (bắt buộc với mọi tài xế) ───────────────
    /// <summary>FK → vehicles. Mọi tài xế đều phải có xe (nội bộ: xe công ty, T3: xe khai báo mới).</summary>
    public int? VehicleId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public virtual User? User { get; set; }
    public virtual Vehicle? Vehicle { get; set; }
    public virtual ICollection<JobOrder> JobOrders { get; set; } = new List<JobOrder>();
}
