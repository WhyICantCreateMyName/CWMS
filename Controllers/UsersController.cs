using CWMS_API.Models;
using CWMS_API.Utils;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System.Security.Claims;
using System.Text.Json;

namespace CWMS_API.Controllers
{
    public class RegisterRequest
    {
        public string Username { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public short RoleId { get; set; }
        public string? Phone { get; set; }
        public string? LicenseClass { get; set; }
    }

    public class UpdateUserRequest
    {
        public string? FullName { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? Password { get; set; }
        public string? LicenseClass { get; set; }
        public string? Status { get; set; }
        public short RoleId { get; set; }
    }

    [Route("user")]
    [ApiController]
    [Authorize]
    public class UsersController : ControllerBase
    {
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public UsersController(DBContext context, IConfiguration config)
        {
            _context = context;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        [HttpPost("register")]
        [AllowAnonymous]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            var userExists = await _context.Users.AnyAsync(u => u.Username == request.Username);

            if (userExists)
            {
                return BadRequest(new { message = "Username already exists." });
            }

            var roleExists = await _context.Roles.AnyAsync(r => r.RoleId == request.RoleId);

            if (!roleExists)
            {
                return BadRequest(new { message = "Role not found." });
            }

            string passwordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);

            try
            {
                var user = new User
                {
                    UserId = Guid.NewGuid(),
                    Username = request.Username,
                    PasswordHash = passwordHash,
                    FullName = request.FullName,
                    Email = request.Email,
                    RoleId = request.RoleId,
                    Phone = request.Phone,
                    LicenseClass = request.LicenseClass,
                    Status = "Active",
                    CreateAt = DateTime.UtcNow
                };

                _context.Users.Add(user);
                await _context.SaveChangesAsync();

                return Ok(new { message = "User registered successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> GetUsers(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? status = null)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.Users.Include(u => u.Role).AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
            {
                query = query.Where(u => u.Username.Contains(keyword) || u.FullName.Contains(keyword) || u.Email.Contains(keyword));
            }

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(u => u.Status == status);
            }

            var total = await query.CountAsync();
            var items = await query
                .OrderByDescending(u => u.CreateAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            var formattedItems = items.Select(u => new
            {
                u.UserId,
                u.Username,
                u.FullName,
                u.Email,
                u.Phone,
                u.LicenseClass,
                u.Status,
                u.CreateAt,
                Role = new { u.Role.RoleId, u.Role.RoleName }
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetUserById(Guid id)
        {
            var user = await _context.Users.Include(u => u.Role).FirstOrDefaultAsync(u => u.UserId == id);

            if (user == null) return NotFound(new { message = "User not found." });

            return Ok(new
            {
                user.UserId,
                user.Username,
                user.FullName,
                user.Email,
                user.Phone,
                user.LicenseClass,
                user.Status,
                user.CreateAt,
                Role = new { user.Role.RoleId, user.Role.RoleName }
            });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateUser(Guid id, [FromBody] UpdateUserRequest request)
        {
            var user = await _context.Users.FindAsync(id);

            if (user == null) return NotFound(new { message = "User not found." });

            var currentUserId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var isAdmin = User.IsInRole("Admin");

            if (!isAdmin && currentUserId != id.ToString())
            {
                return Forbid();
            }

            if (!isAdmin && !string.IsNullOrEmpty(request.Status))
            {
                return StatusCode(403, new { message = "You do not have permission to modify the status field." });
            }

            if (!string.IsNullOrEmpty(request.Password))
            {
                user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
            }

            if (request.FullName != null) user.FullName = request.FullName;
            if (request.Email != null) user.Email = request.Email;
            if (request.Phone != null) user.Phone = request.Phone;
            if (request.LicenseClass != null) user.LicenseClass = request.LicenseClass;
            if (request.Status != null) user.Status = request.Status;
            if (request.RoleId > 0) user.RoleId = request.RoleId;

            try
            {
                await _context.SaveChangesAsync();
                return Ok(new { message = "User updated successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteUser(Guid id)
        {
            var user = await _context.Users.FindAsync(id);

            if (user == null) return NotFound(new { message = "User not found." });

            try
            {
                user.Status = "Deactivated";
                await _context.SaveChangesAsync();

                return Ok(new { message = "User deleted successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}