using CWMS_API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace CWMS_API.Controllers
{
    [Route("statistic")]
    [ApiController]
    [Authorize(Roles = "Admin,Dispatcher")]
    public class StatisticController : ControllerBase
    {
        private readonly DBContext _context;

        public StatisticController(DBContext context)
        {
            _context = context;
        }

        [HttpGet("revenue")]
        public async Task<IActionResult> GetRevenueStatistics([FromQuery] string? startDate, [FromQuery] string? endDate)
        {
            DateOnly? start = null;
            DateOnly? end = null;

            if (!string.IsNullOrEmpty(startDate) && DateOnly.TryParse(startDate, out var parsedStart))
            {
                start = parsedStart;
            }
            if (!string.IsNullOrEmpty(endDate) && DateOnly.TryParse(endDate, out var parsedEnd))
            {
                end = parsedEnd;
            }

            var query = _context.Invoices.AsQueryable();

            if (start.HasValue)
            {
                query = query.Where(i => i.IssueDate >= start.Value);
            }
            if (end.HasValue)
            {
                query = query.Where(i => i.IssueDate <= end.Value);
            }

            var invoices = await query
                .Include(i => i.Customer)
                .Include(i => i.InvoiceLines)
                .ToListAsync();

            var totalPaidAmount = invoices.Where(i => i.Status == "PAID").Sum(i => i.TotalAmount);
            var totalUnpaidAmount = invoices.Where(i => i.Status == "UNPAID" || i.Status == "PENDING").Sum(i => i.TotalAmount);

            var totalInvoiceCount = invoices.Count;
            var paidInvoiceCount = invoices.Count(i => i.Status == "PAID");
            var unpaidInvoiceCount = invoices.Count(i => i.Status == "UNPAID" || i.Status == "PENDING");

            var revenueByService = invoices
                .Where(i => i.Status == "PAID")
                .SelectMany(i => i.InvoiceLines)
                .GroupBy(l => l.ChargeType)
                .Select(g => new
                {
                    ChargeType = g.Key,
                    TotalAmount = g.Sum(l => l.TotalPrice)
                })
                .OrderByDescending(x => x.TotalAmount)
                .ToList();

            var revenueByMonth = invoices
                .Where(i => i.Status == "PAID")
                .GroupBy(i => new { i.IssueDate.Year, i.IssueDate.Month })
                .Select(g => new
                {
                    Year = g.Key.Year,
                    Month = g.Key.Month,
                    Label = $"{g.Key.Month:D2}/{g.Key.Year}",
                    TotalAmount = g.Sum(i => i.TotalAmount),
                    Count = g.Count()
                })
                .OrderBy(x => x.Year).ThenBy(x => x.Month)
                .ToList();

            var topCustomers = invoices
                .Where(i => i.Status == "PAID")
                .GroupBy(i => new { i.CustomerId, i.Customer.CompanyName })
                .Select(g => new
                {
                    CustomerId = g.Key.CustomerId,
                    CompanyName = g.Key.CompanyName,
                    TotalPaid = g.Sum(i => i.TotalAmount),
                    InvoiceCount = g.Count()
                })
                .OrderByDescending(x => x.TotalPaid)
                .Take(5)
                .ToList();

            return Ok(new
            {
                Filter = new
                {
                    StartDate = start,
                    EndDate = end
                },
                Summary = new
                {
                    TotalPaidAmount = totalPaidAmount,
                    TotalUnpaidAmount = totalUnpaidAmount,
                    TotalInvoiceCount = totalInvoiceCount,
                    PaidInvoiceCount = paidInvoiceCount,
                    UnpaidInvoiceCount = unpaidInvoiceCount,
                    CollectionRatePercent = totalInvoiceCount > 0 ? Math.Round((double)paidInvoiceCount / totalInvoiceCount * 100, 2) : 0
                },
                RevenueByService = revenueByService,
                RevenueByMonth = revenueByMonth,
                TopCustomers = topCustomers
            });
        }

        [HttpGet("job-order")]
        public async Task<IActionResult> GetJobOrderStatistics()
        {
            var allJobStats = await _context.JobOrders
                .Select(j => new 
                { 
                    Status = j.JobProgresses.OrderByDescending(p => p.CompletedAt).Select(p => p.Status).FirstOrDefault() ?? "PENDING", 
                    j.JobType 
                })
                .ToListAsync();

            var summary = new
            {
                pending = allJobStats.Count(j => j.Status == "PENDING"),
                in_progress = allJobStats.Count(j => j.Status == "IN_PROGRESS"),
                completed = allJobStats.Count(j => j.Status == "COMPLETED"),
                cancelled = allJobStats.Count(j => j.Status == "CANCELLED"),
                total = allJobStats.Count
            };

            var jobTypeSummary = new
            {
                GATEIN = allJobStats.Count(j => j.JobType == "GATEIN"),
                GATEOUT = allJobStats.Count(j => j.JobType == "GATEOUT"),
                REPOSITION = allJobStats.Count(j => j.JobType == "REPOSITION")
            };

            var recentPendingJobs = await _context.JobOrders
                .Include(j => j.IsoCodeNavigation)
                .Include(j => j.Driver)
                    .ThenInclude(d => d!.User)
                .Include(j => j.Driver)
                    .ThenInclude(d => d!.Vehicle)
                .Include(j => j.Contract)
                .Include(j => j.Block)
                .Include(j => j.JobProgresses)
                .Where(j => (j.JobProgresses.OrderByDescending(p => p.CompletedAt).Select(p => p.Status).FirstOrDefault() ?? "PENDING") == "PENDING")
                .OrderByDescending(j => j.CreateAt)
                .Take(8)
                .ToListAsync();

            var formattedRecentPending = recentPendingJobs.Select(j => new
            {
                j.JobId,
                j.JobType,
                j.Status,
                j.EPodUrl,
                j.CompletedAt,
                j.YardId,
                j.BlockId,
                j.ContractId,
                j.CargoWeight,
                j.OccupiedPos,
                j.IsReefer,
                j.TypeId,
                j.StartLat,
                j.StartLng,
                j.StartName,
                j.EndLat,
                j.EndLng,
                j.EndName,
                j.RouteGeometry,
                Container = j.IsoCodeNavigation == null ? null : new
                {
                    j.IsoCodeNavigation.IsoCode,
                    j.IsoCodeNavigation.SizeType,
                    j.IsoCodeNavigation.MaxPayload,
                    j.IsoCodeNavigation.Status
                },
                Driver = j.Driver == null ? null : new
                {
                    j.Driver.DriverId,
                    j.Driver.IsInternal,
                    FullName = j.Driver.IsInternal ? j.Driver.User!.FullName : j.Driver.FullName,
                    Phone = j.Driver.IsInternal ? j.Driver.User!.Phone : j.Driver.Phone,
                },
                Vehicle = j.Driver?.Vehicle == null ? null : new
                {
                    j.Driver.Vehicle.VehicleId,
                    j.Driver.Vehicle.LicensePlate,
                    j.Driver.Vehicle.VehicleType
                },
                Contract = j.Contract == null ? null : new
                {
                    j.Contract.ContractId,
                    j.Contract.ContractNumber
                },
                Block = j.Block == null ? null : new
                {
                    j.Block.BlockId,
                    j.Block.BlockName
                }
            }).ToList();

            // 3. Thống kê cảnh báo lưu bãi (Storage Alerts - Quá hạn hoặc Sắp quá hạn trong 48 giờ)
            var now = DateTime.UtcNow;
            var warningThreshold = now.AddDays(2);

            var storageAlerts = await _context.InventoryLedgers
                .Include(l => l.Contract)
                    .ThenInclude(c => c.Customer)
                .Where(l => l.Status == "IN_YARD" && l.StorageDeadline.HasValue && l.StorageDeadline <= warningThreshold)
                .OrderBy(l => l.StorageDeadline)
                .Select(l => new
                {
                    l.LedgerId,
                    l.IsoCode,
                    GateInTime = l.GateInTime,
                    StorageDeadline = l.StorageDeadline,
                    CompanyName = l.Contract.Customer.CompanyName,
                    IsOverdue = l.StorageDeadline < now,
                    RemainingHours = l.StorageDeadline.HasValue ? Math.Round((l.StorageDeadline.Value - now).TotalHours, 1) : 0
                })
                .Take(10)
                .ToListAsync();

            // 4. Trả về đối tượng thống kê tích hợp cho Client Dashboard
            return Ok(new
            {
                Summary = summary,
                JobTypeSummary = jobTypeSummary,
                RecentPending = formattedRecentPending,
                StorageAlerts = storageAlerts
            });
        }
    }
}