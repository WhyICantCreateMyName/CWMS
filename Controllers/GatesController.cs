using CWMS_API.Models;
using CWMS_API.Utils;
using CWMS_API.Services;
using System.Net;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CWMS_API.Controllers
{
    [Route("gate")]
    [ApiController]
    [Authorize(Roles = "Admin,Gatekeeper")]
    public class GatesController : ControllerBase
    {
        private readonly Services.JobOrders _jobOrdersService;
        private readonly Services.Invoices _invoiceService;

        public GatesController(
            Services.JobOrders jobOrdersService,
            Services.Invoices invoiceService)
        {
            _jobOrdersService = jobOrdersService;
            _invoiceService = invoiceService;
        }

        [HttpGet("verify-container/{isoCode}")]
        public async Task<IActionResult> VerifyContainer(string isoCode)
        {
            var (_, items) = await _jobOrdersService.GetJobOrdersAsync(1, 1, isoCode, null, "PENDING,IN_PROGRESS,YARD_CHECKED", null);
            var job = items.FirstOrDefault();

            if (job == null)
            {
                throw new AppException("Không tìm thấy lệnh vận chuyển cho container này.", HttpStatusCode.NotFound);
            }

            return Ok(new
            {
                job.JobId,
                job.IsoCode,
                job.JobType,
                job.Status,
                TruckPlate = job.Driver?.Vehicle?.LicensePlate,
                job.IsReefer,
                job.CargoWeight,
                job.SealNo,
                JobProgresses = job.JobProgresses?.Select(p => new
                {
                    p.ProgressId,
                    p.JobId,
                    p.Status,
                    p.CompletedAt
                }).OrderBy(p => p.CompletedAt).ToList(),
                Driver = job.Driver != null ? new { FullName = job.Driver.IsInternal ? job.Driver.User?.FullName : job.Driver.FullName } : null,
                Vehicle = job.Driver?.Vehicle != null ? new { job.Driver.Vehicle.LicensePlate } : null,
                Block = job.Block != null ? new { job.Block.BlockName } : null,
                job.OccupiedPos,
                Container = job.IsoCodeNavigation != null ? new { job.IsoCodeNavigation.IsoCode, job.IsoCodeNavigation.SizeType } : null,
                job.StorageDeadline
            });
        }

        [HttpPost("verify-code")]
        public async Task<IActionResult> VerifyCode([FromBody] VerifyCodeRequest request)
        {
            var job = await _jobOrdersService.VerifyGateEntryCodeAsync(request.Code, request.LicensePlate);

            return Ok(new
            {
                job.JobId,
                job.IsoCode,
                job.JobType,
                job.Status,
                CompanyName = job.Contract?.Customer?.CompanyName,
                job.IsReefer,
                job.CargoWeight,
                job.SealNo,
                JobProgresses = job.JobProgresses?.Select(p => new
                {
                    p.ProgressId,
                    p.JobId,
                    p.Status,
                    p.CompletedAt
                }).OrderBy(p => p.CompletedAt).ToList(),
                Driver = job.Driver != null ? new { FullName = job.Driver.IsInternal ? job.Driver.User?.FullName : job.Driver.FullName } : null,
                Vehicle = job.Driver?.Vehicle != null ? new { job.Driver.Vehicle.LicensePlate } : null,
                Block = job.Block != null ? new { job.Block.BlockName } : null,
                job.OccupiedPos,
                Container = job.IsoCodeNavigation != null ? new { job.IsoCodeNavigation.IsoCode, job.IsoCodeNavigation.SizeType } : null,
                job.StorageDeadline
            });
        }

        [HttpPost("check-in")]
        public async Task<IActionResult> GateCheckIn([FromBody] GateCheckInRequest request)
        {
            var job = await _jobOrdersService.GateCheckInAsync(
                request.JobId,
                request.SealNo,
                request.LicensePlate
            );

            return Ok(new { message = "Xác nhận vào cổng thành công.", status = job.Status });
        }

        [HttpPost("check-out")]
        public async Task<IActionResult> GateCheckOut([FromBody] GateCheckOutRequest request)
        {
            try
            {
                // 1. Complete the GateOut job — trả về LedgerId vừa được đóng sổ
                var exportedLedgerId = await _jobOrdersService.CompleteJobAsync(request.JobId);

                // 2. Sinh hóa đơn nháp từ đúng ledger vừa được xuất
                Invoice? invoice = null;
                if (exportedLedgerId.HasValue)
                {
                    invoice = await _invoiceService.CreateInvoiceFromLedgerAsync(exportedLedgerId.Value);
                }

                return Ok(new
                {
                    message = "Xác nhận ra cổng thành công. Lệnh đã hoàn thành.",
                    status = JobOrderStatus.COMPLETED,
                    invoiceId = invoice?.InvoiceId,
                    invoiceNumber = invoice?.InvoiceNumber,
                    totalAmount = invoice?.TotalAmount
                });
            }
            catch (AppException)
            {
                throw;
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi xác nhận Gate-Out: " + ex.Message, HttpStatusCode.InternalServerError);
            }
        }
    }

    public class VerifyCodeRequest
    {
        public string Code { get; set; } = string.Empty;
        public string LicensePlate { get; set; } = string.Empty;
    }

    public class GateCheckInRequest
    {
        public Guid JobId { get; set; }
        public string? SealNo { get; set; }
        public string? LicensePlate { get; set; }
    }

    public class GateCheckOutRequest
    {
        public Guid JobId { get; set; }
    }
}
