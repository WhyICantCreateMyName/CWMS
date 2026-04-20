using Microsoft.EntityFrameworkCore;
using CWMS_API.Models;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System.Text.Json;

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
    [Authorize(Roles = "Admin,Accountant")]
    public class InvoicesController : ControllerBase
    {
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public InvoicesController(DBContext context, IConfiguration config)
        {
            _context = context;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        [HttpGet]
        public async Task<IActionResult> GetInvoices(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] Guid? customerId = null,
            [FromQuery] Guid? contractId = null,
            [FromQuery] string? status = null)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.Invoices.AsQueryable();

            if (customerId.HasValue) query = query.Where(i => i.CustomerId == customerId);
            if (contractId.HasValue) query = query.Where(i => i.ContractId == contractId);
            if (!string.IsNullOrEmpty(status)) query = query.Where(i => i.Status == status);

            var total = await query.CountAsync();
            var items = await query
                .OrderByDescending(i => i.CreateAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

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
        public async Task<IActionResult> GetInvoiceById(Guid id)
        {
            var invoice = await _context.Invoices
                .Include(i => i.InvoiceLines)
                .FirstOrDefaultAsync(i => i.InvoiceId == id);

            if (invoice == null) return NotFound(new { message = "Invoice not found" });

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

        [HttpPost]
        public async Task<IActionResult> CreateInvoice([FromBody] CreateInvoiceRequest request)
        {
            if (request.Lines == null || !request.Lines.Any())
                return BadRequest(new { message = "Invoice must contain at least one line." });

            if (request.PeriodStart > request.PeriodEnd)
                return BadRequest(new { message = "Period start date cannot be greater than end date." });

            var contract = await _context.Contracts
                .Include(c => c.Customer)
                .FirstOrDefaultAsync(c => c.ContractId == request.ContractId && c.Status == "Active");

            if (contract == null) return BadRequest(new { message = "Active contract not found." });

            decimal subtotal = 0;
            var invoiceLines = new List<InvoiceLine>();

            foreach (var line in request.Lines)
            {
                decimal unitPrice = line.ChargeType switch
                {
                    "LoLo_20ft" => contract.Lolo20ftFee,
                    "LoLo_40ft" => contract.Lolo40ft45ftFee,
                    "LoLo_45ft" => contract.Lolo40ft45ftFee,
                    "Storage_Tier1" => contract.Tier1Fee,
                    "Storage_Tier2" => contract.Tier2Fee,
                    "Storage_Tier3" => contract.Tier3Fee,
                    "Reefer_Power" => contract.ReeferPowerFee,
                    _ => 0
                };

                if (unitPrice == 0) return BadRequest(new { message = $"Invalid or unconfigured charge type: {line.ChargeType}" });

                decimal totalPrice = line.Quantity * unitPrice;
                subtotal += totalPrice;

                invoiceLines.Add(new InvoiceLine
                {
                    LineId = Guid.NewGuid(),
                    LedgerId = line.LedgerId,
                    IsoCode = line.IsoCode,
                    ChargeType = line.ChargeType,
                    Description = line.Description,
                    Quantity = line.Quantity,
                    UnitPrice = unitPrice,
                    TotalPrice = totalPrice
                });
            }

            decimal vatAmount = subtotal * (request.VatRate / 100);
            decimal totalAmount = subtotal + vatAmount;

            string invoiceNumber = $"INV-{DateTime.Now:yyyyMMdd}-{Guid.NewGuid().ToString()[..4].ToUpper()}";
            DateOnly issueDate = DateOnly.FromDateTime(DateTime.Today);
            DateOnly dueDate = issueDate.AddDays(15);

            try
            {
                var invoice = new Invoice
                {
                    InvoiceId = Guid.NewGuid(),
                    InvoiceNumber = invoiceNumber,
                    ContractId = request.ContractId,
                    CustomerId = contract.CustomerId,
                    PeriodStart = DateOnly.FromDateTime(request.PeriodStart),
                    PeriodEnd = DateOnly.FromDateTime(request.PeriodEnd),
                    IssueDate = issueDate,
                    DueDate = dueDate,
                    Subtotal = subtotal,
                    VatRate = request.VatRate,
                    VatAmount = vatAmount,
                    TotalAmount = totalAmount,
                    Status = "Draft",
                    InvoiceLines = invoiceLines
                };

                _context.Invoices.Add(invoice);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Invoice created successfully", invoiceId = invoice.InvoiceId, invoiceNumber = invoiceNumber });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = "Database error.", details = ex.Message });
            }
        }

        [HttpPut("{id}/status")]
        public async Task<IActionResult> UpdateInvoiceStatus(Guid id, [FromBody] UpdateInvoiceStatusRequest request)
        {
            var invoice = await _context.Invoices.FindAsync(id);

            if (invoice == null) return NotFound(new { message = "Invoice not found." });

            try
            {
                invoice.Status = request.Status;
                if (request.PdfUrl != null) invoice.PdfUrl = request.PdfUrl;

                await _context.SaveChangesAsync();

                return Ok(new { message = "Invoice status updated successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}