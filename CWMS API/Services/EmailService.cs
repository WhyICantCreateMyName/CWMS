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
                    Subject = $"[CWMS] Vui lòng hoàn tất khai báo thông tin tài xế cho lệnh {isoCode}",
                    Body = $@"
                        <div style='font-family: ""Segoe UI"", Arial, sans-serif; max-width: 600px; margin: 40px auto; padding: 32px; border: 1px solid #e2e8f0; border-radius: 4px; color: #1e293b; line-height: 1.6;'>
                            
                            <div style='margin-bottom: 24px;'>
                                <span style='font-size: 20px; font-weight: 800; color: #0f172a; letter-spacing: 0.5px;'>CWMS</span>
                                <span style='font-size: 12px; color: #64748b; margin-left: 8px; border-left: 1px solid #cbd5e1; padding-left: 8px;'>LOGISTICS SYSTEM</span>
                            </div>

                            <h2 style='color: #1e3a8a; font-size: 20px; font-weight: 700; margin-top: 0; margin-bottom: 8px; letter-spacing: -0.3px;'>
                                Vui lòng hoàn tất khai báo thông tin tài xế cho lệnh {isoCode}
                            </h2>
                            
                            <hr style='border: 0; border-top: 1px solid #e2e8f0; margin-bottom: 24px;'/>
                            
                            <p style='margin-bottom: 16px;'>Kính gửi <strong>Quý đối tác / Khách hàng</strong>,</p>
                            
                            <p style='margin-bottom: 16px;'>
                                Hệ thống điều hành CWMS xác nhận đã khởi tạo thành công lệnh vận chuyển container cho đơn vị <strong>{customerName}</strong>. 
                            </p>
                            
                            <p style='margin-bottom: 24px;'>
                                Để hoàn tất thủ tục và tối ưu thời gian giải phóng xe tại cổng kiểm soát, Quý công ty vui lòng <strong>chuyển tiếp liên kết dưới đây cho đơn vị vận tải hoặc tài xế trực tiếp</strong> để thực hiện khai báo thông tin phương tiện:
                            </p>

                            <div style='background: #f8fafc; border-left: 4px solid #1e3a8a; padding: 24px; margin: 28px 0; border-radius: 0 4px 4px 0;'>
                                <p style='margin: 0 0 16px 0; color: #475569; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;'>
                                    Cổng thông tin khai báo (Dành cho tài xế)
                                </p>
                                
                                <a href='{authorizeUrl}' style='display: inline-block; background-color: #1e3a8a; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 4px; font-size: 14px; font-weight: 600; letter-spacing: 0.3px; box-shadow: 0 2px 4px rgba(30,58,138,0.15); text-align: center;'>
                                    Bắt đầu khai báo phương tiện
                                </a>
                                
                                <div style='margin-top: 16px; padding-top: 16px; border-top: 1px dashed #e2e8f0;'>
                                    <p style='margin: 0 0 4px 0; font-size: 11px; color: #94a3b8;'>Nếu nút trên không hoạt động, vui lòng truy cập đường dẫn trực tiếp:</p>
                                    <a href='{authorizeUrl}' style='font-size: 12px; color: #2563eb; word-break: break-all; text-decoration: none;'>{authorizeUrl}</a>
                                </div>
                            </div>
                            
                            <hr style='border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;'/>
                            
                            <table style='width: 100%; font-size: 12px; color: #94a3b8; line-height: 1.5;'>
                                <tr>
                                    <td>
                                        <strong>TRUNG TÂM ĐIỀU HÀNH CẢNG HẢI PHÒNG - HỆ THỐNG CWMS</strong><br/>
                                        Email: support@thanhcanghaiphong.online | Hotline: (84) 1900 xxxx<br/>
                                        <span style='color: #cbd5e1; font-size: 11px;'>Đây là thư thoại thông báo tự động từ hệ thống. Vui lòng không phản hồi trực tiếp email này.</span>
                                    </td>
                                </tr>
                            </table>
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
