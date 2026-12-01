using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using CWMS_API.Models;
using CWMS_API.Utils;
using CWMS_API.Controllers;

namespace CWMS_API.Services
{
    public class Invoices
    {
        private readonly DBContext _context;
        private readonly EmailService _emailService;
        private readonly int _maxLimit;

        public Invoices(DBContext context, IConfiguration config, EmailService emailService)
        {
            _context = context;
            _emailService = emailService;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        public async Task<(int total, List<Invoice> items)> GetInvoicesAsync(int page, int limit, Guid? customerId, Guid? contractId, string? status)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.Invoices
                .Include(i => i.Contract)
                .AsQueryable();

            if (customerId.HasValue) query = query.Where(i => i.Contract.CustomerId == customerId);
            if (contractId.HasValue) query = query.Where(i => i.ContractId == contractId);
            if (!string.IsNullOrEmpty(status)) query = query.Where(i => i.Status == status);

            var total = await query.CountAsync();
            var items = await query
                .OrderByDescending(i => i.CreateAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            return (total, items);
        }

        public async Task<Invoice> GetInvoiceByIdAsync(Guid id)
        {
            var invoice = await _context.Invoices
                .Include(i => i.InvoiceLines)
                .FirstOrDefaultAsync(i => i.InvoiceId == id);

            if (invoice == null)
            {
                throw new AppException("Không tìm thấy hóa đơn.", System.Net.HttpStatusCode.NotFound);
            }

            return invoice;
        }

        public async Task<object> GetBillingPreviewAsync(Guid ledgerId)
        {
            var ledger = await _context.InventoryLedgers
                .Include(l => l.Contract)
                    .ThenInclude(c => c.Customer)
                .Include(l => l.IsoCodeNavigation)
                .FirstOrDefaultAsync(l => l.LedgerId == ledgerId);

            if (ledger == null)
            {
                throw new AppException("Không tìm thấy container trong sổ lưu kho.", System.Net.HttpStatusCode.NotFound);
            }

            var contract = ledger.Contract;
            var now = ledger.GateOutTime ?? DateTime.UtcNow;
            var duration = now - ledger.GateInTime;
            var lines = new List<object>();

            bool is20ft = ledger.IsoCodeNavigation.SizeType.StartsWith("20");
            decimal loloFee = is20ft ? contract.Lolo20ftFee : contract.Lolo40ft45ftFee;
            lines.Add(new { Type = is20ft ? "LoLo_20ft" : "LoLo_40ft", Name = "Phí nâng hạ (LoLo)", Quantity = 1m, UnitPrice = loloFee, Total = loloFee });

            if (contract.InternalTransportFee > 0)
            {
                var internalJobs = await _context.JobOrders
                    .Include(j => j.Driver)
                        .ThenInclude(d => d!.Vehicle)
                    .Include(j => j.JobProgresses)
                    .Where(j => j.IsoCode == ledger.IsoCode
                             && j.Driver != null
                             && j.Driver.IsInternal == true
                             && (j.JobProgresses.OrderByDescending(p => p.CompletedAt).Select(p => p.Status).FirstOrDefault() ?? "PENDING") == "COMPLETED")
                    .ToListAsync();

                if (internalJobs.Count > 0)
                {
                    double totalDistance = 0;
                    foreach (var j in internalJobs)
                    {
                        double dist;
                        if (j.RouteDistanceM.HasValue && j.RouteDistanceM.Value > 0)
                            dist = j.RouteDistanceM.Value / 1000.0;
                        else
                            dist = CalculateDistance(j.StartLat, j.StartLng, j.EndLat, j.EndLng);
                        if (dist <= 0) dist = 10.0;
                        totalDistance += dist;
                    }

                    lines.Add(new
                    {
                        Type = "Transport_Internal",
                        Name = $"Phí vận chuyển nội bộ ({internalJobs.Count} chuyến, tổng {totalDistance:F1} Km)",
                        Quantity = (decimal)totalDistance,
                        UnitPrice = contract.InternalTransportFee,
                        Total = Math.Round((decimal)totalDistance * contract.InternalTransportFee, 2)
                    });
                }
            }

            int totalDays = (int)Math.Ceiling(duration.TotalDays);
            if (totalDays > contract.FreeDays)
            {
                int tier1Days = Math.Max(0, Math.Min(totalDays, contract.Tier1MaxDay) - contract.FreeDays);
                if (tier1Days > 0)
                    lines.Add(new { Type = "Storage_Tier1", Name = $"Phí lưu bãi bậc 1 (ngày {contract.FreeDays + 1}–{contract.Tier1MaxDay})", Quantity = (decimal)tier1Days, UnitPrice = contract.Tier1Fee, Total = tier1Days * contract.Tier1Fee });

                if (totalDays > contract.Tier1MaxDay)
                {
                    int tier2Days = Math.Min(totalDays, contract.Tier2MaxDay) - contract.Tier1MaxDay;
                    if (tier2Days > 0)
                        lines.Add(new { Type = "Storage_Tier2", Name = $"Phí lưu bãi bậc 2 (ngày {contract.Tier1MaxDay + 1}–{contract.Tier2MaxDay})", Quantity = (decimal)tier2Days, UnitPrice = contract.Tier2Fee, Total = tier2Days * contract.Tier2Fee });
                }

                if (totalDays > contract.Tier2MaxDay)
                {
                    int tier3Days = totalDays - contract.Tier2MaxDay;
                    lines.Add(new { Type = "Storage_Tier3", Name = $"Phí lưu bãi bậc 3 (ngày {contract.Tier2MaxDay + 1}+)", Quantity = (decimal)tier3Days, UnitPrice = contract.Tier3Fee, Total = tier3Days * contract.Tier3Fee });
                }
            }

            if (ledger.IsReefer && contract.ReeferPowerFee > 0)
            {
                int totalHours = (int)Math.Ceiling(duration.TotalHours);
                if (totalHours > 0)
                    lines.Add(new { Type = "Reefer_Power", Name = $"Phí cắm điện Reefer ({totalHours} giờ)", Quantity = (decimal)totalHours, UnitPrice = contract.ReeferPowerFee, Total = totalHours * contract.ReeferPowerFee });
            }

            return new
            {
                LedgerId = ledger.LedgerId,
                IsoCode = ledger.IsoCode,
                ContractId = contract.ContractId,
                CustomerName = contract.Customer?.CompanyName,
                PeriodStart = ledger.GateInTime,
                PeriodEnd = now,
                TotalDays = totalDays,
                FreeDays = contract.FreeDays,
                Lines = lines,
                Subtotal = lines.Sum(l => (decimal)((dynamic)l).Total)
            };
        }

        public async Task<Invoice> CreateInvoiceAsync(Guid contractId, DateTime periodStart, DateTime periodEnd, decimal vatRate, List<InvoiceLineRequest> lines)
        {
            if (lines == null || !lines.Any())
                throw new AppException("Hóa đơn phải có ít nhất một mục.", System.Net.HttpStatusCode.BadRequest);

            if (periodStart > periodEnd)
                throw new AppException("Ngày bắt đầu không thể lớn hơn ngày kết thúc.", System.Net.HttpStatusCode.BadRequest);

            var contract = await _context.Contracts
                .Include(c => c.Customer)
                .FirstOrDefaultAsync(c => c.ContractId == contractId && c.Status == "Active");

            if (contract == null) throw new AppException("Không tìm thấy hợp đồng đang hiệu lực.", System.Net.HttpStatusCode.NotFound);

            decimal subtotal = 0;
            var invoiceLines = new List<InvoiceLine>();

            foreach (var line in lines)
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
                    "Transport_Internal" => contract.InternalTransportFee,
                    _ => 0
                };

                if (unitPrice == 0) throw new AppException($"Loại phí không hợp lệ hoặc chưa được cấu hình: {line.ChargeType}", System.Net.HttpStatusCode.BadRequest);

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

            decimal vatAmount = subtotal * (vatRate / 100);
            decimal totalAmount = subtotal + vatAmount;

            string invoiceNumber = $"INV-{DateTime.Now:yyyyMMdd}-{Guid.NewGuid().ToString()[..4].ToUpper()}";
            DateOnly issueDate = DateOnly.FromDateTime(DateTime.Today);
            DateOnly dueDate = issueDate.AddDays(15);

            var invoice = new Invoice
            {
                InvoiceId = Guid.NewGuid(),
                InvoiceNumber = invoiceNumber,
                ContractId = contractId,
                CustomerId = contract.CustomerId,
                PeriodStart = DateOnly.FromDateTime(periodStart),
                PeriodEnd = DateOnly.FromDateTime(periodEnd),
                IssueDate = issueDate,
                DueDate = dueDate,
                Subtotal = subtotal,
                VatRate = vatRate,
                VatAmount = vatAmount,
                TotalAmount = totalAmount,
                Status = InvoiceStatus.DRAFT,
                InvoiceLines = invoiceLines
            };

            _context.Invoices.Add(invoice);
            await _context.SaveChangesAsync();

            if (!string.IsNullOrEmpty(contract.Customer.Email))
            {
                try
                {
                    await _emailService.SendInvoiceEmailAsync(
                        contract.Customer.Email,
                        contract.Customer.CompanyName,
                        invoiceNumber,
                        totalAmount
                    );
                    invoice.Status = InvoiceStatus.UNPAID;
                    await _context.SaveChangesAsync();
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[API EMAIL ERROR] Không thể gửi email hóa đơn {invoiceNumber}: {ex.Message}");
                }
            }

            return invoice;
        }

        public async Task<Invoice> CreateInvoiceFromLedgerAsync(Guid ledgerId)
        {
            var previewObj = await GetBillingPreviewAsync(ledgerId);
            dynamic preview = previewObj;

            var lines = new List<InvoiceLineRequest>();
            foreach (var line in preview.Lines)
            {
                lines.Add(new InvoiceLineRequest
                {
                    LedgerId = preview.LedgerId,
                    IsoCode = preview.IsoCode,
                    ChargeType = line.Type,
                    Description = line.Name,
                    Quantity = line.Quantity
                });
            }

            return await CreateInvoiceAsync(
                preview.ContractId,
                preview.PeriodStart,
                preview.PeriodEnd,
                8.00m, // VAT Rate
                lines
            );
        }

        public async Task UpdateInvoiceStatusAsync(List<Guid> ids, string status, string? pdfUrl)
        {
            if (ids == null || ids.Count == 0) return;

            var invoices = await _context.Invoices
                .Include(i => i.Contract)
                    .ThenInclude(c => c.Customer)
                .Where(i => ids.Contains(i.InvoiceId))
                .ToListAsync();

            if (invoices.Count == 0)
            {
                throw new AppException("Không tìm thấy các hóa đơn yêu cầu.", System.Net.HttpStatusCode.NotFound);
            }

            foreach (var invoice in invoices)
            {
                invoice.Status = status;
                if (pdfUrl != null) invoice.PdfUrl = pdfUrl;
            }

            await _context.SaveChangesAsync();

            if (status == InvoiceStatus.PAID)
            {
                foreach (var invoice in invoices)
                {
                    if (invoice.Customer != null && !string.IsNullOrEmpty(invoice.Customer.Email))
                    {
                        try
                        {
                            await _emailService.SendPaymentSuccessEmailAsync(
                                invoice.Customer.Email,
                                invoice.Customer.CompanyName,
                                invoice.InvoiceNumber,
                                invoice.TotalAmount
                            );
                        }
                        catch (Exception ex)
                        {
                            Console.WriteLine($"[API EMAIL ERROR] Không thể gửi email xác nhận thanh toán thành công {invoice.InvoiceNumber}: {ex.Message}");
                        }
                    }
                }
            }
        }

        private static double CalculateDistance(decimal? startLat, decimal? startLng, decimal? endLat, decimal? endLng)
        {
            if (!startLat.HasValue || !startLng.HasValue || !endLat.HasValue || !endLng.HasValue)
                return 0;

            double r = 6371;
            double dLat = (double)(endLat.Value - startLat.Value) * Math.PI / 180;
            double dLng = (double)(endLng.Value - startLng.Value) * Math.PI / 180;
            double a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                       Math.Cos((double)startLat.Value * Math.PI / 180) * Math.Cos((double)endLat.Value * Math.PI / 180) *
                       Math.Sin(dLng / 2) * Math.Sin(dLng / 2);
            double c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
            return r * c;
        }
    }
}
