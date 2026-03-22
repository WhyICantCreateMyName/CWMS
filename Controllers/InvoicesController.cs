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
        private readonly DbHelper _dbHelper;
        private readonly int _maxLimit;

        public InvoicesController(DbHelper dbHelper, IConfiguration config)
        {
            _dbHelper = dbHelper;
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

            var items = await _dbHelper.QueryAsync<Invoice>(
                "SELECT * FROM fn_get_invoices(@p_page, @p_limit, @p_customer_id, @p_contract_id, @p_status)",
                new
                {
                    p_page = page,
                    p_limit = limit,
                    p_customer_id = customerId,
                    p_contract_id = contractId,
                    p_status = status
                }
            );

            var total = items.FirstOrDefault()?.TotalCount ?? 0;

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
            var invoice = await _dbHelper.QueryFirstOrDefaultAsync<Invoice>(
                "SELECT * FROM fn_get_invoice(@p_invoice_id)",
                new { p_invoice_id = id }
            );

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
                Lines = string.IsNullOrEmpty(invoice.Lines) ? new List<InvoiceLine>() : JsonSerializer.Deserialize<List<InvoiceLine>>(invoice.Lines)
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateInvoice([FromBody] CreateInvoiceRequest request)
        {
            if (request.Lines == null || !request.Lines.Any())
                return BadRequest(new { message = "Invoice must contain at least one line." });

            if (request.PeriodStart > request.PeriodEnd)
                return BadRequest(new { message = "Period start date cannot be greater than end date." });

            var contract = await _dbHelper.QueryFirstOrDefaultAsync<Contract>(
                "SELECT * FROM contracts WHERE contract_id = @Id AND status = 'Active'",
                new { Id = request.ContractId }
            );

            if (contract == null) return BadRequest(new { message = "Active contract not found." });

            decimal subtotal = 0;
            var processedLines = new List<object>();

            foreach (var line in request.Lines)
            {
                decimal unitPrice = line.ChargeType switch
                {
                    "LoLo_20ft" => contract.Lolo20ftFee,
                    "LoLo_40ft" => contract.Lolo40ftFee,
                    "LoLo_45ft" => contract.Lolo45ftFee,
                    "Storage_Tier1" => contract.Tier1Fee,
                    "Storage_Tier2" => contract.Tier2Fee,
                    "Storage_Tier3" => contract.Tier3Fee,
                    "Reefer_Power" => contract.ReeferPowerFee,
                    _ => 0
                };

                if (unitPrice == 0) return BadRequest(new { message = $"Invalid or unconfigured charge type: {line.ChargeType}" });

                decimal totalPrice = line.Quantity * unitPrice;
                subtotal += totalPrice;

                processedLines.Add(new
                {
                    ledger_id = line.LedgerId?.ToString() ?? "",
                    iso_code = line.IsoCode,
                    charge_type = line.ChargeType,
                    description = line.Description,
                    quantity = line.Quantity,
                    unit_price = unitPrice,
                    total_price = totalPrice
                });
            }

            decimal vatAmount = subtotal * (request.VatRate / 100);
            decimal totalAmount = subtotal + vatAmount;

            string invoiceNumber = $"INV-{DateTime.Now:yyyyMMdd}-{Guid.NewGuid().ToString()[..4].ToUpper()}";
            DateTime issueDate = DateTime.Today;
            DateTime dueDate = issueDate.AddDays(15);

            var linesJson = JsonSerializer.Serialize(processedLines);

            try
            {
                var newInvoiceId = await _dbHelper.ExecuteScalarAsync<Guid>(
                    "SELECT fn_post_invoice(@p_invoice_number, @p_contract_id, @p_customer_id, @p_period_start, @p_period_end, @p_issue_date, @p_due_date, @p_subtotal, @p_vat_rate, @p_vat_amount, @p_total_amount, @p_lines::JSONB)",
                    new
                    {
                        p_invoice_number = invoiceNumber,
                        p_contract_id = request.ContractId,
                        p_customer_id = contract.Customer.CustomerId,
                        p_period_start = request.PeriodStart,
                        p_period_end = request.PeriodEnd,
                        p_issue_date = issueDate,
                        p_due_date = dueDate,
                        p_subtotal = subtotal,
                        p_vat_rate = request.VatRate,
                        p_vat_amount = vatAmount,
                        p_total_amount = totalAmount,
                        p_lines = linesJson
                    }
                );

                return Ok(new { message = "Invoice created successfully", invoiceId = newInvoiceId, invoiceNumber = invoiceNumber });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = "Database error.", details = ex.MessageText });
            }
        }

        [HttpPut("{id}/status")]
        public async Task<IActionResult> UpdateInvoiceStatus(Guid id, [FromBody] UpdateInvoiceStatusRequest request)
        {
            var invoiceExists = await _dbHelper.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM invoices WHERE invoice_id = @Id)",
                new { Id = id }
            );

            if (!invoiceExists) return NotFound(new { message = "Invoice not found." });

            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_put_invoice_status",
                    new
                    {
                        p_invoice_id = id,
                        p_status = request.Status,
                        p_pdf_url = request.PdfUrl
                    }
                );

                return Ok(new { message = "Invoice status updated successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }
    }
}