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
        public async Task SendVerificationCodeEmailAsync(string toEmail, string customerName, string verificationCode, string isoCode)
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
                    _logger.LogWarning("Email settings are not configured. Skipping verification email for {Code}", verificationCode);
                    return;
                }

                // Generate QR code PNG from the verification code
                byte[] qrBytes;
                using (var qrGenerator = new QRCoder.QRCodeGenerator())
                {
                    var qrData = qrGenerator.CreateQrCode(verificationCode, QRCoder.QRCodeGenerator.ECCLevel.Q);
                    var qrCode = new QRCoder.PngByteQRCode(qrData);
                    qrBytes = qrCode.GetGraphic(10);
                }

                var mailMessage = new MailMessage
                {
                    From = new MailAddress(fromEmail!, "CWMS Dispatching"),
                    Subject = $"[CWMS] Mã Xác Nhận Vận Chuyển Container {isoCode}",
                    IsBodyHtml = true
                };

                // Embed QR image as inline attachment
                var qrStream = new MemoryStream(qrBytes);
                var qrAttachment = new Attachment(qrStream, "qrcode.png", "image/png");
                qrAttachment.ContentId = "qrcode";
                qrAttachment.ContentDisposition.Inline = true;
                qrAttachment.ContentDisposition.DispositionType = System.Net.Mime.DispositionTypeNames.Inline;
                mailMessage.Attachments.Add(qrAttachment);

                mailMessage.Body = $@"
                    <h3>Kính gửi khách hàng {customerName},</h3>
                    <p>Lệnh điều động xe cho container <strong>{isoCode}</strong> của quý khách đã được tạo thành công trên hệ thống CWMS.</p>
                    <p>Quý khách vui lòng gửi thông tin này cho nhà xe hoặc tài xế để xuất trình tại Cổng khi vào bãi:</p>

                    <table style='border-collapse:collapse; margin:20px 0;'>
                        <tr>
                            <td style='padding-right:30px; vertical-align:top;'>
                                <p style='margin:0 0 8px 0; color:#555; font-size:13px;'>MÃ XÁC NHẬN (nhập tay)</p>
                                <div style='background-color:#f4f4f4; padding:15px 25px; border-radius:8px; text-align:center;'>
                                    <h2 style='color:#0056b3; letter-spacing:3px; margin:0; font-family:monospace;'>{verificationCode}</h2>
                                </div>
                            </td>
                            <td style='vertical-align:top;'>
                                <p style='margin:0 0 8px 0; color:#555; font-size:13px;'>HOẶC QUÉT MÃ QR</p>
                                <img src='cid:qrcode' width='160' height='160' style='display:block; border:1px solid #e2e8f0; border-radius:8px;' />
                            </td>
                        </tr>
                    </table>

                    <p><em>(Tài xế cung cấp mã hoặc cho bảo vệ quét QR tại cổng để xác nhận vào bãi)</em></p>
                    <br/>
                    <p>Trân trọng,</p>
                    <p><strong>Đội ngũ vận hành CWMS</strong></p>";

                mailMessage.To.Add(toEmail);

                using var smtpClient = new SmtpClient(smtpHost, smtpPort)
                {
                    Credentials = new NetworkCredential(smtpUser, smtpPass),
                    EnableSsl = true
                };

                await smtpClient.SendMailAsync(mailMessage);
                _logger.LogInformation("Verification code email sent successfully to {Email} for {Code}", toEmail, verificationCode);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send verification email to {Email}", toEmail);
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
