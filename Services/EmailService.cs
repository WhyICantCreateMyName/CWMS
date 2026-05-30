using System.Net;
using System.Net.Mail;

namespace CWMS_API.Services
{
    public class EmailService
    {
        private readonly IConfiguration _config;
        private readonly ILogger<EmailService> _logger;

        public EmailService(IConfiguration config, ILogger<EmailService> logger)
        {
            _config = config;
            _logger = logger;
        }

        public async Task SendInvoiceEmailAsync(string toEmail, string customerName, string invoiceNumber, decimal amount)
        {
            try
            {
                var smtpHost = _config["Email:SmtpHost"] ?? "smtp.gmail.com";
                var smtpPort = int.Parse(_config["Email:SmtpPort"] ?? "587");
                var smtpUser = _config["Email:SmtpUser"];
                var smtpPass = _config["Email:SmtpPass"];
                var fromEmail = _config["Email:FromEmail"] ?? smtpUser;

                if (string.IsNullOrEmpty(smtpUser) || string.IsNullOrEmpty(smtpPass))
                {
                    _logger.LogWarning("Email settings are not configured. Skipping email for {Invoice}", invoiceNumber);
                    return;
                }

                var mailMessage = new MailMessage
                {
                    From = new MailAddress(fromEmail!, "CWMS Billing"),
                    Subject = $"[CWMS] Thông báo hóa đơn điện tử - {invoiceNumber}",
                    Body = $@"
                        <h3>Kính gửi quý khách hàng {customerName},</h3>
                        <p>Hệ thống CWMS xin thông báo hóa đơn điện tử cho container của quý khách đã được khởi tạo thành công.</p>
                        <ul>
                            <li><strong>Số hóa đơn:</strong> {invoiceNumber}</li>
                            <li><strong>Tổng số tiền:</strong> {amount:N0} VNĐ</li>
                            <li><strong>Ngày phát hành:</strong> {DateTime.Now:dd/MM/yyyy}</li>
                        </ul>
                        <p>Quý khách vui lòng kiểm tra thông tin trên hệ thống Dashboard để biết thêm chi tiết.</p>
                        <br/>
                        <p>Trân trọng,</p>
                        <p><strong>Đội ngũ vận hành CWMS</strong></p>",
                    IsBodyHtml = true
                };
                mailMessage.To.Add(toEmail);

                using var smtpClient = new SmtpClient(smtpHost, smtpPort)
                {
                    Credentials = new NetworkCredential(smtpUser, smtpPass),
                    EnableSsl = true
                };

                await smtpClient.SendMailAsync(mailMessage);
                _logger.LogInformation("Invoice email sent successfully to {Email} for {Invoice}", toEmail, invoiceNumber);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send invoice email to {Email}", toEmail);
            }
        }
        public async Task SendAuthorizeLinkEmailAsync(string toEmail, string customerName, string authorizeUrl, string isoCode)
        {
            try
            {
                var smtpHost = _config["Email:SmtpHost"] ?? "smtp.gmail.com";
                var smtpPort = int.Parse(_config["Email:SmtpPort"] ?? "587");
                var smtpUser = _config["Email:SmtpUser"];
                var smtpPass = _config["Email:SmtpPass"];
                var fromEmail = _config["Email:FromEmail"] ?? smtpUser;

                if (string.IsNullOrEmpty(smtpUser) || string.IsNullOrEmpty(smtpPass))
                {
                    _logger.LogWarning("Email settings are not configured. Skipping authorize link email for {IsoCode}", isoCode);
                    return;
                }

                var mailMessage = new MailMessage
                {
                    From = new MailAddress(fromEmail!, "CWMS Dispatching"),
                    Subject = $"[CWMS] Link Ủy Quyền Tài Xế - Container {isoCode}",
                    Body = $@"
                        <div style='font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.08);'>
                            <h2 style='color: #0056b3; margin-top: 0;'>Lệnh Vận Chuyển Container — Ủy Quyền Tài Xế</h2>
                            <hr style='border: 0; border-top: 1px solid #e2e8f0; margin-bottom: 20px;'/>
                            <p>Kính gửi quý khách hàng <strong>{customerName}</strong>,</p>
                            <p>Lệnh điều động phương tiện cho container <strong style='color:#0056b3;'>{isoCode}</strong> của quý khách đã được tạo thành công trên hệ thống CWMS.</p>
                            <p>Quý khách vui lòng <strong>chuyển đường link bên dưới cho tài xế bên thứ ba</strong> để họ đăng ký thông tin trước khi vào cổng:</p>

                            <div style='background: #f0f7ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 20px; margin: 24px 0; text-align: center;'>
                                <p style='margin: 0 0 12px 0; color: #1e40af; font-size: 13px; text-transform: uppercase; letter-spacing: 1px;'>LINK ỦY QUYỀN TÀI XẾ</p>
                                <a href='{authorizeUrl}' style='display: inline-block; background-color: #0056b3; color: white; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 15px; font-weight: bold;'>
                                    Truy cập trang khai báo thông tin
                                </a>
                                <p style='margin: 16px 0 0 0; font-size: 12px; color: #6b7280; word-break: break-all;'>{authorizeUrl}</p>
                            </div>

                            <p><em>⚠️ Tài xế cần truy cập link trên, điền đầy đủ thông tin cá nhân và phương tiện trước khi đến cổng. Link chỉ sử dụng được <strong>một lần</strong>.</em></p>
                            <hr style='border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;'/>
                            <p style='color: #64748b; font-size: 13px; margin: 0;'>Đây là email tự động từ hệ thống quản lý cảng CWMS. Vui lòng không trả lời thư này.</p>
                        </div>",
                    IsBodyHtml = true
                };
                mailMessage.To.Add(toEmail);

                using var smtpClient = new SmtpClient(smtpHost, smtpPort)
                {
                    Credentials = new NetworkCredential(smtpUser, smtpPass),
                    EnableSsl = true
                };

                await smtpClient.SendMailAsync(mailMessage);
                _logger.LogInformation("Authorize link email sent successfully to {Email} for {IsoCode}", toEmail, isoCode);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send authorize link email to {Email}", toEmail);
            }
        }

        public async Task SendPortalOtpEmailAsync(string toEmail, string customerName, string otp)
        {
            try
            {
                var smtpHost = _config["Email:SmtpHost"] ?? "smtp.gmail.com";
                var smtpPort = int.Parse(_config["Email:SmtpPort"] ?? "587");
                var smtpUser = _config["Email:SmtpUser"];
                var smtpPass = _config["Email:SmtpPass"];
                var fromEmail = _config["Email:FromEmail"] ?? smtpUser;

                if (string.IsNullOrEmpty(smtpUser) || string.IsNullOrEmpty(smtpPass))
                {
                    _logger.LogWarning("Email settings are not configured. Skipping OTP email for {Email}", toEmail);
                    return;
                }

                var mailMessage = new MailMessage
                {
                    From = new MailAddress(fromEmail!, "CWMS Customer Portal"),
                    Subject = $"[CWMS] Mã OTP xác nhận đăng nhập Cổng khách hàng - {otp}",
                    Body = $@"
                        <div style='font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);'>
                            <h2 style='color: #0056b3; margin-top: 0;'>CWMS Customer Portal</h2>
                            <hr style='border: 0; border-top: 1px solid #e2e8f0; margin-bottom: 20px;'/>
                            <p>Kính gửi quý khách hàng <strong>{customerName}</strong>,</p>
                            <p>Hệ thống nhận được yêu cầu đăng nhập vào Cổng thông tin khách hàng từ địa chỉ email này.</p>
                            <p>Mã xác thực OTP của quý khách là:</p>
                            <div style='background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 15px 25px; border-radius: 8px; display: inline-block; margin: 15px 0;'>
                                <h1 style='color: #0284c7; letter-spacing: 5px; margin: 0; font-family: monospace; font-size: 32px;'>{otp}</h1>
                            </div>
                            <p>Mã OTP có hiệu lực trong vòng <strong>5 phút</strong>. Quý khách vui lòng không chia sẻ mã này cho bất kỳ ai.</p>
                            <hr style='border: 0; border-top: 1px solid #e2e8f0; margin-top: 20px; margin-bottom: 20px;'/>
                            <p style='color: #64748b; font-size: 13px; margin: 0;'>Đây là email tự động từ hệ thống quản lý cảng CWMS. Vui lòng không trả lời thư này.</p>
                        </div>",
                    IsBodyHtml = true
                };
                mailMessage.To.Add(toEmail);

                using var smtpClient = new SmtpClient(smtpHost, smtpPort)
                {
                    Credentials = new NetworkCredential(smtpUser, smtpPass),
                    EnableSsl = true
                };

                await smtpClient.SendMailAsync(mailMessage);
                _logger.LogInformation("Portal OTP email sent successfully to {Email}", toEmail);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send Portal OTP email to {Email}", toEmail);
            }
        }

        public async Task SendPaymentSuccessEmailAsync(string toEmail, string customerName, string invoiceNumber, decimal amount)
        {
            try
            {
                var smtpHost = _config["Email:SmtpHost"] ?? "smtp.gmail.com";
                var smtpPort = int.Parse(_config["Email:SmtpPort"] ?? "587");
                var smtpUser = _config["Email:SmtpUser"];
                var smtpPass = _config["Email:SmtpPass"];
                var fromEmail = _config["Email:FromEmail"] ?? smtpUser;

                if (string.IsNullOrEmpty(smtpUser) || string.IsNullOrEmpty(smtpPass))
                {
                    _logger.LogWarning("Email settings are not configured. Skipping payment success email for {Invoice}", invoiceNumber);
                    return;
                }

                var mailMessage = new MailMessage
                {
                    From = new MailAddress(fromEmail!, "CWMS Billing"),
                    Subject = $"[CWMS] Xác nhận thanh toán thành công - Hóa đơn {invoiceNumber}",
                    Body = $@"
                        <div style='font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);'>
                            <h2 style='color: #4CAF50; margin-top: 0;'>Xác Nhận Thanh Toán Thành Công</h2>
                            <hr style='border: 0; border-top: 1px solid #e2e8f0; margin-bottom: 20px;'/>
                            <p>Kính gửi quý khách hàng <strong>{customerName}</strong>,</p>
                            <p>Hệ thống CWMS xin xác nhận chúng tôi đã nhận được thanh toán hoàn tất cho hóa đơn điện tử của quý khách:</p>
                            <ul>
                                <li><strong>Số hóa đơn:</strong> {invoiceNumber}</li>
                                <li><strong>Số tiền đã thanh toán:</strong> {amount:N0} VNĐ</li>
                                <li><strong>Thời gian thanh toán:</strong> {DateTime.Now:dd/MM/yyyy HH:mm:ss}</li>
                                <li><strong>Phương thức:</strong> VNPay</li>
                                <li><strong>Trạng thái:</strong> Đã thanh toán (PAID)</li>
                            </ul>
                            <p>Hệ thống đã cập nhật trạng thái hóa đơn của quý khách sang trạng thái <strong>Đã thanh toán</strong>. Quý khách có thể xem và tải xuống biên lai chi tiết tại trang Cổng khách hàng.</p>
                            <hr style='border: 0; border-top: 1px solid #e2e8f0; margin-top: 20px; margin-bottom: 20px;'/>
                            <p style='color: #64748b; font-size: 13px; margin: 0;'>Trân trọng,</p>
                            <p style='color: #1e293b; font-weight: bold; margin: 5px 0 0 0;'>Đội ngũ vận hành CWMS</p>
                        </div>",
                    IsBodyHtml = true
                };
                mailMessage.To.Add(toEmail);

                using var smtpClient = new SmtpClient(smtpHost, smtpPort)
                {
                    Credentials = new NetworkCredential(smtpUser, smtpPass),
                    EnableSsl = true
                };

                await smtpClient.SendMailAsync(mailMessage);
                _logger.LogInformation("Payment success email sent successfully to {Email} for {Invoice}", toEmail, invoiceNumber);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send payment success email to {Email}", toEmail);
            }
        }
    }
}
