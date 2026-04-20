namespace CWMS_API.Interface
{
    public class User
    {
        public long TotalCount { get; set; }
        public Guid UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        public short RoleId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public string? LicenseClass { get; set; }
        public string Email { get; set; } = string.Empty;
        public string Status { get; set; }
        public DateTimeOffset CreateAt { get; set; }
        public Role Role { get; set; } = null!;
    }
}
