using CWMS_API.Models;
using CWMS_API.Utils;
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
    }

    [Route("user")]
    [ApiController]
    [Authorize]
    public class UsersController : ControllerBase
    {
        private readonly DbHelper _dbHelper;
        private readonly int _maxLimit;

        public UsersController(DbHelper dbHelper, IConfiguration config)
        {
            _dbHelper = dbHelper;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        [HttpPost("register")]
        //[Authorize(Roles = "Admin")]
        [AllowAnonymous]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            var userExists = await _dbHelper.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM users WHERE username = @Username)",
                new { Username = request.Username }
            );

            if (userExists)
            {
                return BadRequest(new { message = "Username already exists." });
            }

            var roleExists = await _dbHelper.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM roles WHERE role_id = @RoleId)",
                new { RoleId = request.RoleId }
            );

            if (!roleExists)
            {
                return BadRequest(new { message = "Role not found." });
            }

            string passwordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);

            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_post_user",
                    new
                    {
                        p_username = request.Username,
                        p_password_hash = passwordHash,
                        p_full_name = request.FullName,
                        p_email = request.Email,
                        p_role_id = request.RoleId,
                        p_phone = request.Phone,
                        p_license_class = request.LicenseClass
                    }
                );

                return Ok(new { message = "User registered successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }

        [HttpGet]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetUsers(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? status = null)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var items = await _dbHelper.QueryAsync<User>(
                "SELECT * FROM fn_get_users(@p_page, @p_limit, @p_keyword, @p_status)",
                new
                {
                    p_page = page,
                    p_limit = limit,
                    p_keyword = keyword,
                    p_status = status
                }
            );

            var total = items.FirstOrDefault()?.TotalCount ?? 0;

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
                u.Role
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetUserById(Guid id)
        {
            var user = await _dbHelper.QueryFirstOrDefaultAsync<User>(
                "SELECT * FROM fn_get_user(@p_user_id)",
                new { p_user_id = id }
            );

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
                user.Role
            });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateUser(Guid id, [FromBody] UpdateUserRequest request)
        {
            var userExists = await _dbHelper.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM users WHERE user_id = @Id)",
                new { Id = id }
            );

            if (!userExists) return NotFound(new { message = "User not found." });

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

            string? passwordHash = null;
            if (!string.IsNullOrEmpty(request.Password))
            {
                passwordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
            }

            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_put_user",
                    new
                    {
                        p_user_id = id,
                        p_full_name = request.FullName,
                        p_email = request.Email,
                        p_phone = request.Phone,
                        p_license_class = request.LicenseClass,
                        p_password_hash = passwordHash,
                        p_status = request.Status
                    }
                );

                return Ok(new { message = "User updated successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }
    }
}