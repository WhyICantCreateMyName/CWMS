using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using CWMS_API.Models;
using CWMS_API.Utils;

namespace CWMS_API.Services
{
    public class Users
    {
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public Users(DBContext context, IConfiguration config)
        {
            _context = context;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        public async Task RegisterAsync(User user, string password)
        {
            var userExists = await _context.Users.AnyAsync(u => u.Username == user.Username);
            if (userExists)
            {
                throw new AppException("Tên đăng nhập đã tồn tại trong hệ thống.", System.Net.HttpStatusCode.BadRequest, "username");
            }

            if (!ValidationUtils.IsValidEmail(user.Email))
            {
                throw new AppException("Định dạng Email không hợp lệ.", System.Net.HttpStatusCode.BadRequest, "email");
            }

            var roleExists = await _context.Roles.AnyAsync(r => r.RoleId == user.RoleId);
            if (!roleExists)
            {
                throw new AppException("Vai trò người dùng không tồn tại.", System.Net.HttpStatusCode.BadRequest, "roleId");
            }

            user.UserId = Guid.NewGuid();
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(password);
            user.Status = "Active";
            user.CreateAt = DateTime.UtcNow;

            _context.Users.Add(user);
            await _context.SaveChangesAsync();
        }

        public async Task<(int total, List<User> items)> GetUsersAsync(int page, int limit, string? keyword, string? status, int? roleId = null, bool? hasVehicle = null)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.Users.Include(u => u.Role).Include(u => u.DriverProfile).ThenInclude(d => d!.Vehicle).AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
            {
                query = query.Where(u =>
                    EF.Functions.ILike(EF.Functions.Unaccent(u.Username), "%" + EF.Functions.Unaccent(keyword) + "%") ||
                    EF.Functions.ILike(EF.Functions.Unaccent(u.FullName), "%" + EF.Functions.Unaccent(keyword) + "%") ||
                    EF.Functions.ILike(EF.Functions.Unaccent(u.Email), "%" + EF.Functions.Unaccent(keyword) + "%")
                );
            }

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(u => u.Status == status);
            }

            if (roleId.HasValue)
            {
                query = query.Where(u => u.RoleId == roleId.Value);
            }

            if (hasVehicle.HasValue)
            {
                if (hasVehicle.Value)
                {
                    query = query.Where(u => u.DriverProfile != null && u.DriverProfile.Vehicle != null);
                }
                else
                {
                    query = query.Where(u => u.DriverProfile == null || u.DriverProfile.Vehicle == null);
                }
            }

            var total = await query.CountAsync();
            var items = await query
                .OrderByDescending(u => u.CreateAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            return (total, items);
        }

        public async Task<User> GetUserByIdAsync(Guid id)
        {
            var user = await _context.Users.Include(u => u.Role).FirstOrDefaultAsync(u => u.UserId == id);
            if (user == null)
            {
                throw new AppException("Không tìm thấy người dùng.", System.Net.HttpStatusCode.NotFound);
            }
            return user;
        }

        public async Task<User> GetProfileAsync(Guid id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null)
            {
                throw new AppException("Không tìm thấy thông tin cá nhân người dùng.", System.Net.HttpStatusCode.NotFound);
            }
            return user;
        }

        public async Task UpdateUserAsync(Guid id, User updatedUser, string? newPassword, bool isAdmin, string? statusToUpdate)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null)
            {
                throw new AppException("Không tìm thấy người dùng.", System.Net.HttpStatusCode.NotFound);
            }

            if (!isAdmin && !string.IsNullOrEmpty(statusToUpdate))
            {
                throw new AppException("Bạn không có quyền chỉnh sửa trạng thái người dùng.", System.Net.HttpStatusCode.Forbidden, "status");
            }

            if (!string.IsNullOrEmpty(newPassword))
            {
                user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(newPassword);
            }

            if (updatedUser.FullName != null) user.FullName = updatedUser.FullName;
            if (updatedUser.Email != null)
            {
                if (!ValidationUtils.IsValidEmail(updatedUser.Email))
                {
                    throw new AppException("Định dạng Email không hợp lệ.", System.Net.HttpStatusCode.BadRequest, "email");
                }
                user.Email = updatedUser.Email;
            }
            if (updatedUser.Phone != null) user.Phone = updatedUser.Phone;
            if (statusToUpdate != null) user.Status = statusToUpdate;
            if (updatedUser.RoleId > 0) user.RoleId = updatedUser.RoleId;

            await _context.SaveChangesAsync();
        }

        public async Task DeleteUserAsync(Guid id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null)
            {
                throw new AppException("Không tìm thấy người dùng.", System.Net.HttpStatusCode.NotFound);
            }

            user.Status = "Deactivated";
            await _context.SaveChangesAsync();
        }
    }
}
