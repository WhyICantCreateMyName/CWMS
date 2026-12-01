using CWMS_API.Models;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CWMS_API.Services;
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using System.Text;

namespace CWMS_API.Controllers
{
    public class InvoiceLineRequest
    {
        public Guid? LedgerId { get; set; }
        public string IsoCode { get; set; } = string.Empty;
        public string ChargeType { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal Quantity { get; set; }
    }

    public class CreateInvoiceRequest
    {
        public Guid ContractId { get; set; }
        public DateTime PeriodStart { get; set; }
        public DateTime PeriodEnd { get; set; }
        public decimal VatRate { get; set; } = 8.00m;
        public List<InvoiceLineRequest> Lines { get; set; } = new();
    }

    public class UpdateInvoiceStatusRequest
    {
        public string Status { get; set; } = string.Empty;
        public string? PdfUrl { get; set; }
    }

    [Route("invoice")]
    [ApiController]
    [Authorize]
    public class InvoicesController : ControllerBase
    {
        private readonly Services.Invoices _invoiceService;
        private readonly Services.VnPayService _vnPayService;
        private readonly DBContext _context;
        private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, List<Guid>> _pendingTransactions = new();

        public InvoicesController(
            Services.Invoices invoiceService,
            Services.VnPayService vnPayService,
            DBContext context)
        {
            _invoiceService = invoiceService;
            _vnPayService = vnPayService;
            _context = context;
        }

        [HttpGet]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> GetInvoices(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] Guid? customerId = null,
            [FromQuery] Guid? contractId = null,
            [FromQuery] string? status = null)
        {
            var (total, items) = await _invoiceService.GetInvoicesAsync(page, limit, customerId, contractId, status);

            var formattedItems = items.Select(i => new
            {
                i.InvoiceId,
                i.InvoiceNumber,
                i.ContractId,
                i.CustomerId,
                i.PeriodStart,
                i.PeriodEnd,
                i.IssueDate,
                i.DueDate,
                i.Subtotal,
                i.VatRate,
                i.VatAmount,
                i.TotalAmount,
                i.Status,
                i.PdfUrl
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> GetInvoiceById(Guid id)
        {
            var invoice = await _invoiceService.GetInvoiceByIdAsync(id);

            return Ok(new
            {
                invoice.InvoiceId,
                invoice.InvoiceNumber,
                invoice.ContractId,
                invoice.CustomerId,
                invoice.PeriodStart,
                invoice.PeriodEnd,
                invoice.IssueDate,
                invoice.DueDate,
                invoice.Subtotal,
                invoice.VatRate,
                invoice.VatAmount,
                invoice.TotalAmount,
                invoice.Status,
                invoice.PdfUrl,
                Lines = invoice.InvoiceLines
            });
        }

        [HttpGet("preview/{ledgerId}")]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> GetBillingPreview(Guid ledgerId)
        {
            var preview = await _invoiceService.GetBillingPreviewAsync(ledgerId);
            return Ok(preview);
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> CreateInvoice([FromBody] CreateInvoiceRequest request)
        {
            var invoice = await _invoiceService.CreateInvoiceAsync(
                request.ContractId,
                request.PeriodStart,
                request.PeriodEnd,
                request.VatRate,
                request.Lines
            );

            return Ok(new { message = "Thêm mới hóa đơn thành công", invoiceId = invoice.InvoiceId, invoiceNumber = invoice.InvoiceNumber });
        }

        [HttpPut("{id}/status")]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> UpdateInvoiceStatus(Guid id, [FromBody] UpdateInvoiceStatusRequest request)
        {
            try
            {
                await _invoiceService.UpdateInvoiceStatusAsync(new List<Guid> { id }, request.Status, request.PdfUrl);
                return Ok(new { message = "Cập nhật trạng thái hóa đơn thành công" });
            }
            catch (AppException)
            {
                throw;
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi cập nhật trạng thái hóa đơn: " + ex.Message);
            }
        }

        [HttpGet("{id}/payment-url")]
        public async Task<IActionResult> GetPaymentUrl(Guid id)
        {
            var invoice = await _invoiceService.GetInvoiceByIdAsync(id);
            var ipAddr = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "127.0.0.1";

            var paymentUrl = _vnPayService.CreatePaymentUrl(
                invoice.InvoiceId.ToString(),
                invoice.TotalAmount,
                $"Thanh toan hoa don {invoice.InvoiceNumber}",
                ipAddr,
                Request
            );

            return Ok(new { paymentUrl });
        }

        [HttpGet("portal/unpaid")]
        public async Task<IActionResult> GetPortalUnpaidInvoices()
        {
            var customerIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (customerIdStr == null)
            {
                return Unauthorized(new { message = "Phiên đăng nhập của khách hàng đã hết hạn hoặc không hợp lệ." });
            }

            var customerId = Guid.Parse(customerIdStr);
            var invoices = await _context.Invoices
                .Where(i => i.Contract.CustomerId == customerId && (i.Status == InvoiceStatus.DRAFT || i.Status == InvoiceStatus.UNPAID))
                .OrderByDescending(i => i.IssueDate)
                .Select(i => new
                {
                    i.InvoiceId,
                    i.InvoiceNumber,
                    i.IssueDate,
                    i.DueDate,
                    i.Subtotal,
                    i.VatRate,
                    i.VatAmount,
                    i.TotalAmount,
                    i.Status
                })
                .ToListAsync();

            return Ok(invoices);
        }

        public class GroupPaymentRequest
        {
            public List<Guid> InvoiceIds { get; set; } = new();
        }

        [HttpPost("payment/group-url")]
        public async Task<IActionResult> CreateGroupPaymentUrl([FromBody] GroupPaymentRequest request)
        {
            var customerIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (customerIdStr == null)
            {
                return Unauthorized(new { message = "Phiên đăng nhập đã hết hạn." });
            }

            if (request.InvoiceIds == null || request.InvoiceIds.Count == 0)
            {
                throw new AppException("Danh sách hóa đơn thanh toán không được để trống.");
            }

            var customerId = Guid.Parse(customerIdStr);
            var invoices = await _context.Invoices
                .Where(i => request.InvoiceIds.Contains(i.InvoiceId) && i.Contract.CustomerId == customerId)
                .ToListAsync();

            if (invoices.Count != request.InvoiceIds.Count)
            {
                throw new AppException("Một số hóa đơn được chọn không tồn tại hoặc không thuộc về tài khoản của bạn.");
            }

            foreach (var invoice in invoices)
            {
                if (invoice.Status == InvoiceStatus.PAID || invoice.Status == InvoiceStatus.CANCELLED)
                {
                    throw new AppException($"Hóa đơn {invoice.InvoiceNumber} đã ở trạng thái {invoice.Status}, không thể thực hiện thanh toán.");
                }
            }

            var totalAmount = invoices.Sum(i => i.TotalAmount);
            var txnId = Guid.NewGuid().ToString();

            // Lưu danh sách ID hóa đơn vào RAM ( ConcurrentDictionary )
            _pendingTransactions[txnId] = request.InvoiceIds;

            var ipAddr = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "127.0.0.1";
            var paymentUrl = _vnPayService.CreatePaymentUrl(
                txnId,
                totalAmount,
                $"Thanh toan gop {invoices.Count} hoa don",
                ipAddr,
                Request
            );

            return Ok(new { paymentUrl });
        }

        [HttpGet("payment/vnpay-callback")]
        [AllowAnonymous]
        public async Task<IActionResult> VnPayCallback()
        {
            var vnpayData = new Dictionary<string, string>();
            foreach (var key in Request.Query.Keys)
            {
                var value = Request.Query[key].ToString();
                if (!string.IsNullOrEmpty(value))
                {
                    vnpayData[key] = value;
                }
            }

            bool isValidSignature = _vnPayService.VerifyReturnUrl(vnpayData);
            if (!isValidSignature)
            {
                return BadRequest(new { message = "Chữ ký bảo mật không hợp lệ." });
            }

            vnpayData.TryGetValue("vnp_TxnRef", out var txnRef);
            vnpayData.TryGetValue("vnp_ResponseCode", out var responseCode);

            if (responseCode == "00" && !string.IsNullOrEmpty(txnRef))
            {
                if (_pendingTransactions.TryRemove(txnRef, out var invoiceIds))
                {
                    // Thanh toán gộp nhiều hóa đơn lưu trên RAM
                    await _invoiceService.UpdateInvoiceStatusAsync(invoiceIds, InvoiceStatus.PAID, null);
                }
                else if (Guid.TryParse(txnRef, out var singleInvoiceId))
                {
                    // Thanh toán đơn lẻ 1 hóa đơn
                    await _invoiceService.UpdateInvoiceStatusAsync(new List<Guid> { singleInvoiceId }, InvoiceStatus.PAID, null);
                }

                var safeResponse = Encoding.UTF8.GetBytes("<html><body style='font-family: Arial, sans-serif; text-align: center; margin-top: 50px;'><h2 style='color: #4CAF50;'>Thanh toán thành công!</h2><p>Hóa đơn của bạn đã được ghi nhận thanh toán hoàn tất.</p><script>setTimeout(function() { window.close(); }, 3000);</script></body></html>");
                return Content(Encoding.UTF8.GetString(safeResponse), "text/html; charset=utf-8");
            }

            return BadRequest(new { message = "Thanh toán thất bại hoặc phản hồi không hợp lệ từ VNPay." });
        }
    }
}