using CWMS_API.Models;
using CWMS_API.Utils;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System.Security.Claims;
using System.Text.Json;
using CWMS_API.Services;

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
    }

    public class UpdateUserRequest
    {
        public string? FullName { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? Password { get; set; }
        public string? Status { get; set; }
        public short RoleId { get; set; }
    }

    [Route("user")]
    [ApiController]
    [Authorize]
    public class UsersController : ControllerBase
    {
        private readonly Users _usersService;

        public UsersController(Users usersService)
        {
            _usersService = usersService;
        }

        [HttpPost("register")]
        [AllowAnonymous]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            try
            {
                var user = new User
                {
                    Username = request.Username,
                    FullName = request.FullName,
                    Email = request.Email,
                    RoleId = request.RoleId,
                    Phone = request.Phone
                };

                await _usersService.RegisterAsync(user, request.Password);

                return Ok(new { message = "Đăng ký người dùng thành công" });
            }
            catch (AppException)
            {
                throw;
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi đăng ký người dùng: " + ex.Message);
            }
        }

        [HttpGet]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> GetUsers(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? status = null,
            [FromQuery] int? roleId = null,
            [FromQuery] bool? hasVehicle = null)
        {
            var (total, items) = await _usersService.GetUsersAsync(page, limit, keyword, status, roleId, hasVehicle);

            var formattedItems = items.Select(u => new
            {
                u.UserId,
                u.Username,
                u.FullName,
                u.Email,
                u.Phone,
                u.Status,
                u.CreateAt,
                Role = new { u.Role.RoleId, u.Role.RoleName },
                Vehicle = u.Driver?.Vehicle != null ? new { u.Driver.Vehicle.VehicleId, u.Driver.Vehicle.LicensePlate, u.Driver.Vehicle.VehicleType } : null,
                Driver = u.Driver != null ? new 
                { 
                    u.Driver.DriverId, 
                    u.Driver.IsInternal, 
                    u.Driver.UserId, 
                    u.Driver.FullName, 
                    u.Driver.Phone, 
                    u.Driver.IdNumber, 
                    u.Driver.VehicleId 
                } : null,
                DriverInfo = u.Driver != null ? new 
                { 
                    u.Driver.DriverId, 
                    u.Driver.IsInternal, 
                    u.Driver.UserId, 
                    u.Driver.FullName, 
                    u.Driver.Phone, 
                    u.Driver.IdNumber, 
                    u.Driver.VehicleId 
                } : null
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetUserById(Guid id)
        {
            var user = await _usersService.GetUserByIdAsync(id);

            return Ok(new
            {
                user.UserId,
                user.Username,
                user.FullName,
                user.Email,
                user.Phone,
                user.Status,
                user.CreateAt,
                Role = new { user.Role.RoleId, user.Role.RoleName }
            });
        }

        [HttpGet("{id}/profile")]
        [AllowAnonymous]
        public async Task<IActionResult> GetProfile(Guid id)
        {
            var user = await _usersService.GetProfileAsync(id);

            return Ok(new
            {
                user.UserId,
                user.FullName
            });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateUser(Guid id, [FromBody] UpdateUserRequest request)
        {
            var currentUserId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var isAdmin = User.IsInRole("Admin");

            if (!isAdmin && currentUserId != id.ToString())
            {
                return Forbid();
            }

            try
            {
                var user = new User
                {
                    FullName = request.FullName,
                    Email = request.Email,
                    Phone = request.Phone,
                    RoleId = request.RoleId
                };

                await _usersService.UpdateUserAsync(id, user, request.Password, isAdmin, request.Status);

                return Ok(new { message = "Cập nhật người dùng thành công" });
            }
            catch (AppException)
            {
                throw;
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi cập nhật dữ liệu: " + ex.Message);
            }
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteUser(Guid id)
        {
            try
            {
                await _usersService.DeleteUserAsync(id);

                return Ok(new { message = "Xóa người dùng thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi xóa người dùng: " + ex.Message);
            }
        }
    }
}