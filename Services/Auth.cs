using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using CWMS_API.Models;
using CWMS_API.Utils;

namespace CWMS_API.Services
{
    public class Auth
    {
        private readonly DBContext _context;
        private readonly IConfiguration _config;

        public Auth(DBContext context, IConfiguration config)
        {
            _context = context;
            _config = config;
        }

        public async Task<User> GetUserInfoAsync(Guid userId)
        {
            var user = await _context.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.UserId == userId);

            if (user == null)
            {
                throw new AppException("Không tìm thấy thông tin người dùng.", System.Net.HttpStatusCode.NotFound);
            }

            return user;
        }

        public async Task<(string token, User user)> LoginAsync(string username, string password, string? deviceToken, string platform)
        {
            var user = await _context.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.Username == username);

            if (user == null || !BCrypt.Net.BCrypt.Verify(password, user.PasswordHash))
            {
                throw new AppException("Tên đăng nhập hoặc mật khẩu không chính xác.", System.Net.HttpStatusCode.Unauthorized);
            }

            if (user.Status == "Inactive")
            {
                throw new AppException("Tài khoản của bạn đã bị khóa hoặc ngừng hoạt động.");
            }

            if (platform == "mobile" && !string.IsNullOrEmpty(deviceToken))
            {
                user.DeviceToken = deviceToken;
                await _context.SaveChangesAsync();
            }

            var token = GenerateJwtToken(user);

            return (token, user);
        }

        private string GenerateJwtToken(User user)
        {
            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.UserId.ToString()),
                new Claim(JwtRegisteredClaimNames.UniqueName, user.Username),
                new Claim("FullName", user.FullName),
                new Claim(ClaimTypes.Role, user.Role.RoleName ?? "")
            };

            var token = new JwtSecurityToken
            (
                issuer: _config["Jwt:Issuer"],
                audience: _config["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddDays(30),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        public string GenerateCustomerJwtToken(Customer customer)
        {
            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, customer.CustomerId.ToString()),
                new Claim(ClaimTypes.NameIdentifier, customer.CustomerId.ToString()),
                new Claim(JwtRegisteredClaimNames.UniqueName, customer.Email),
                new Claim("FullName", customer.CompanyName),
                new Claim(ClaimTypes.Role, "Customer")
            };

            var token = new JwtSecurityToken
            (
                issuer: _config["Jwt:Issuer"],
                audience: _config["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddDays(30),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
