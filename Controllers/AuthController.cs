using CWMS_API.Models;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using CWMS_API.Services;
using Microsoft.EntityFrameworkCore;

namespace CWMS_API.Controllers
{
    [Route("auth")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly Auth _authService;
        private readonly DBContext _context;
        private readonly EmailService _emailService;
        private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, (string Otp, DateTime ExpTime)> _otpCache = new();

        public AuthController(
            Auth authService,
            DBContext context,
            EmailService emailService)
        {
            _authService = authService;
            _context = context;
            _emailService = emailService;
        }

        public class LoginRequest
        {
            public string Username { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
            public string? DeviceToken { get; set; }
        }

        [HttpGet("info")]
        [Authorize]
        public async Task<IActionResult> GetUserInfo()
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var roleStr = User.FindFirst(ClaimTypes.Role)?.Value;

            if (userIdStr == null)
            {
                throw new AppException("Phiên đăng nhập hết hạn hoặc không hợp lệ.", System.Net.HttpStatusCode.Unauthorized);
            }

            if (roleStr == "Customer")
            {
                var customerId = Guid.Parse(userIdStr);
                var customer = await _context.Customers.FirstOrDefaultAsync(c => c.CustomerId == customerId);
                if (customer == null)
                {
                    throw new AppException("Không tìm thấy thông tin khách hàng.", System.Net.HttpStatusCode.NotFound);
                }

                return Ok(new
                {
                    UserId = customer.CustomerId,
                    Username = customer.Email,
                    FullName = customer.CompanyName,
                    Email = customer.Email,
                    Phone = customer.Phone,
                    Status = customer.Status ?? "Active",
                    Role = new { RoleName = "Customer" }
                });
            }

            var user = await _authService.GetUserInfoAsync(Guid.Parse(userIdStr));

            return Ok(new
            {
                user.UserId,
                user.Username,
                user.FullName,
                user.Email,
                user.Phone,
                user.Status,
                user.CreateAt,
                user.Role,
                user.DeviceToken,
                DriverInfo = user.DriverProfile != null ? new
                {
                    user.DriverProfile.DriverId,
                    user.DriverProfile.IsInternal,
                    user.DriverProfile.UserId,
                    user.DriverProfile.FullName,
                    user.DriverProfile.Phone,
                    user.DriverProfile.IdNumber,
                    user.DriverProfile.VehicleId
                } : null
            });
        }

        [HttpPost]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            Console.WriteLine($"Login attempt for user: {request.Username}");

            var platform = Request.Headers["platform"].ToString();
            var (token, user) = await _authService.LoginAsync(request.Username, request.Password, request.DeviceToken, platform);

            if (platform == "mobile")
            {
                return Ok(new
                {
                    message = "Đăng nhập thành công",
                    token = token,
                    user = new
                    {
                        user.UserId,
                        user.Username,
                        user.FullName,
                        user.Email,
                        user.Phone,
                        user.Status,
                        user.CreateAt,
                        user.Role,
                        DeviceToken = request.DeviceToken,
                        DriverInfo = user.DriverProfile != null ? new
                        {
                            user.DriverProfile.DriverId,
                            user.DriverProfile.IsInternal,
                            user.DriverProfile.UserId,
                            user.DriverProfile.FullName,
                            user.DriverProfile.Phone,
                            user.DriverProfile.IdNumber,
                            user.DriverProfile.VehicleId
                        } : null
                    }
                });
            }

            // Cấu hình Cookie an toàn cho Web
            var cookieOptions = new CookieOptions
            {
                HttpOnly = true,
                Secure = true,
                SameSite = SameSiteMode.None,
                Domain = ".thanhcanghaiphong.online", // Cho phép dùng chung cookie giữa các subdomain
                Expires = DateTime.UtcNow.AddDays(1)
            };

            Response.Cookies.Append("jwt_token", token, cookieOptions);

            return Ok(new
            {
                message = "Đăng nhập thành công",
                user = new
                {
                    user.UserId,
                    user.Username,
                    user.FullName,
                    user.Email,
                    user.Phone,
                    user.Status,
                    user.CreateAt,
                    user.Role,
                    DriverInfo = user.DriverProfile != null ? new
                    {
                        user.DriverProfile.DriverId,
                        user.DriverProfile.IsInternal,
                        user.DriverProfile.UserId,
                        user.DriverProfile.FullName,
                        user.DriverProfile.Phone,
                        user.DriverProfile.IdNumber,
                        user.DriverProfile.VehicleId
                    } : null
                }
            });
        }

        [HttpPost("logout")]
        [Authorize]
        public IActionResult Logout()
        {
            Console.WriteLine("Logout");
            var domain = Request.Host.Host;
            var cookieOptions = new CookieOptions
            {
                HttpOnly = true,
                Secure = true,
                SameSite = SameSiteMode.None,
                Expires = DateTime.UtcNow.AddDays(-1)
            };

            if (domain.EndsWith("thanhcanghaiphong.online"))
            {
                cookieOptions.Domain = ".thanhcanghaiphong.online";
            }

            Response.Cookies.Append("jwt_token", "", cookieOptions);
            Response.Cookies.Append("portal_jwt_token", "", cookieOptions);

            return Ok(new { message = "Đăng xuất thành công" });
        }

        [HttpGet("portal/send-otp")]
        [AllowAnonymous]
        public async Task<IActionResult> SendPortalOtp([FromQuery] string email)
        {
            if (string.IsNullOrEmpty(email))
            {
                Console.WriteLine("[Portal OTP] FAIL: Request email parameter is null or empty.");
                throw new AppException("Email không được để trống.");
            }

            Console.WriteLine($"[Portal OTP] INFO: Received OTP request for email: '{email}'");

            var customer = await _context.Customers.FirstOrDefaultAsync(c => c.Email.ToLower() == email.ToLower());
            if (customer == null)
            {
                Console.WriteLine($"[Portal OTP] FAIL: Email '{email}' does not exist in Customers database.");
                throw new AppException("Email không tồn tại trong hệ thống cảng.");
            }

            // Sinh mã OTP 6 chữ số
            var otp = Random.Shared.Next(100000, 999999).ToString();
            var expTime = DateTime.UtcNow.AddMinutes(5);
            _otpCache[email.ToLower()] = (otp, expTime);

            Console.WriteLine($"[Portal OTP] SUCCESS: Generated OTP code '{otp}' for '{customer.Email}' (Company: '{customer.CompanyName}'). Cached in RAM. Expires at: {expTime} UTC");

            // Gửi email OTP
            Console.WriteLine($"[Portal OTP] SMTP: Dispatching verification email containing OTP '{otp}' to hòm thư '{customer.Email}'...");
            await _emailService.SendPortalOtpEmailAsync(customer.Email, customer.CompanyName, otp);
            Console.WriteLine($"[Portal OTP] SMTP: Verification email successfully queued and sent to '{customer.Email}' via Gmail SMTP.");

            return Ok(new { message = "Mã OTP đã được gửi thành công đến hòm thư Gmail của quý khách." });
        }

        public class VerifyOtpRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Otp { get; set; } = string.Empty;
        }

        [HttpPost("portal/verify-otp")]
        [AllowAnonymous]
        public async Task<IActionResult> VerifyPortalOtp([FromBody] VerifyOtpRequest request)
        {
            if (string.IsNullOrEmpty(request.Email) || string.IsNullOrEmpty(request.Otp))
            {
                Console.WriteLine("[Portal OTP] FAIL: Email or OTP in request body is null or empty.");
                throw new AppException("Email và mã OTP không được để trống.");
            }

            var emailKey = request.Email.ToLower();
            Console.WriteLine($"[Portal OTP] INFO: Verifying OTP code for email: '{emailKey}'. Submitted OTP: '{request.Otp}'");

            if (!_otpCache.TryGetValue(emailKey, out var cacheData))
            {
                Console.WriteLine($"[Portal OTP] FAIL: No cached OTP entry found in RAM for email '{emailKey}'. Out of time or not requested.");
                throw new AppException("Mã OTP không hợp lệ hoặc đã hết hạn.");
            }

            if (DateTime.UtcNow > cacheData.ExpTime)
            {
                _otpCache.TryRemove(emailKey, out _);
                Console.WriteLine($"[Portal OTP] FAIL: OTP code for '{emailKey}' has expired. Expired at: {cacheData.ExpTime} UTC. Current: {DateTime.UtcNow} UTC.");
                throw new AppException("Mã OTP đã hết hạn.");
            }

            if (cacheData.Otp != request.Otp)
            {
                Console.WriteLine($"[Portal OTP] FAIL: OTP mismatch for '{emailKey}'. Expected: '{cacheData.Otp}', Submitted: '{request.Otp}'");
                throw new AppException("Mã OTP nhập vào không chính xác.");
            }

            _otpCache.TryRemove(emailKey, out _);
            Console.WriteLine($"[Portal OTP] SUCCESS: OTP matched successfully! Cleared code '{request.Otp}' for '{emailKey}' from RAM.");

            var customer = await _context.Customers.FirstOrDefaultAsync(c => c.Email.ToLower() == emailKey);
            if (customer == null)
            {
                Console.WriteLine($"[Portal OTP] FAIL: OTP matched but Customer record for '{emailKey}' was not found in database.");
                throw new AppException("Không tìm thấy thông tin khách hàng.");
            }

            Console.WriteLine($"[Portal OTP] JWT: Generating secure token for customer '{customer.CompanyName}' (Role: Customer)...");
            var token = _authService.GenerateCustomerJwtToken(customer);

            var cookieOptions = new CookieOptions
            {
                HttpOnly = true,
                Secure = true,
                SameSite = SameSiteMode.None,
                Domain = ".thanhcanghaiphong.online",
                Expires = DateTime.UtcNow.AddDays(1)
            };

            Response.Cookies.Append("portal_jwt_token", token, cookieOptions);

            return Ok(new
            {
                message = "Đăng nhập thành công",
                user = new
                {
                    UserId = customer.CustomerId,
                    Username = customer.Email,
                    FullName = customer.CompanyName,
                    Email = customer.Email,
                    Phone = customer.Phone,
                    Status = customer.Status ?? "Active",
                    Role = new { RoleName = "Customer" }
                }
            });
        }
    }
}
