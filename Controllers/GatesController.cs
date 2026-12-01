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
        private readonly DBContext _dbContext;

        public GatesController(
            Services.JobOrders jobOrdersService,
            Services.Invoices invoiceService,
            DBContext dbContext)
        {
            _jobOrdersService = jobOrdersService;
            _invoiceService = invoiceService;
            _dbContext = dbContext;
        }

        [HttpGet("verify-container/{isoCode}")]
        public async Task<IActionResult> VerifyContainer(string isoCode)
        {
            var (_, items) = await _jobOrdersService.GetJobOrdersAsync(1, 1, isoCode: isoCode, status: "PENDING,IN_PROGRESS,YARD_CHECKED,PICKED_UP");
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

        private async Task SaveContainerEirsAsync(string isoCode, string? eirsJson, List<IFormFile>? eirImages)
        {
            if (string.IsNullOrEmpty(eirsJson)) return;

            try
            {
                var options = new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                var items = System.Text.Json.JsonSerializer.Deserialize<List<EirItemRequest>>(eirsJson, options);
                if (items == null || items.Count == 0) return;

                foreach (var item in items)
                {
                    string? imageUrl = null;
                    if (item.ImageIndex.HasValue && eirImages != null && item.ImageIndex.Value >= 0 && item.ImageIndex.Value < eirImages.Count)
                    {
                        var file = eirImages[item.ImageIndex.Value];
                        var ext = Path.GetExtension(file.FileName);
                        var fileName = $"{isoCode}_{DateTime.UtcNow.Ticks}_{item.ImageIndex.Value}{ext}";
                        await FileHelper.SaveFileAsync(file, "Eir", fileName);
                        imageUrl = $"/Eir/{fileName}";
                    }

                    var eir = new ContainerEir
                    {
                        IsoCode = isoCode,
                        DamageType = item.DamageType,
                        Description = item.Description,
                        ImageUrl = imageUrl,
                        CreatedAt = DateTime.UtcNow
                    };

                    _dbContext.ContainerEirs.Add(eir);
                }

                await _dbContext.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi định dạng danh sách EIR: " + ex.Message, System.Net.HttpStatusCode.BadRequest);
            }
        }

        [HttpPost("check-in")]
        public async Task<IActionResult> GateCheckIn([FromForm] GateCheckInRequest request)
        {
            var job = await _jobOrdersService.GateCheckInAsync(
                request.JobId,
                request.SealNo,
                request.LicensePlate
            );

            await SaveContainerEirsAsync(job.IsoCode, request.EirsJson, request.EirImages);

            return Ok(new { message = "Xác nhận vào cổng thành công.", status = job.Status });
        }

        [HttpPost("check-out")]
        [Authorize(Roles = "Admin,Gatekeeper")]
        public async Task<IActionResult> GateCheckOut([FromForm] GateCheckOutRequest request)
        {
            try
            {
                var job = await _jobOrdersService.GetJobOrderByIdAsync(request.JobId);

                if (request.Signature != null)
                {
                    var ext = Path.GetExtension(request.Signature.FileName);
                    var fileName = $"{request.JobId}{ext}";
                    await FileHelper.SaveFileAsync(request.Signature, "", fileName);
                }

                await SaveContainerEirsAsync(job.IsoCode, request.EirsJson, request.EirImages);

                // 1. GateOut check-out — trả về LedgerId vừa được đóng sổ
                var exportedLedgerId = await _jobOrdersService.GateCheckOutJobAsync(request.JobId);

                // Reload job to get updated status
                var updatedJob = await _jobOrdersService.GetJobOrderByIdAsync(request.JobId);

                // 2. Sinh hóa đơn nháp từ đúng ledger vừa được xuất
                Invoice? invoice = null;
                if (exportedLedgerId.HasValue)
                {
                    invoice = await _invoiceService.CreateInvoiceFromLedgerAsync(exportedLedgerId.Value);
                }

                return Ok(new
                {
                    message = updatedJob.Status == JobOrderStatus.COMPLETED ? "Xác nhận ra cổng thành công. Lệnh đã hoàn thành." : "Xác nhận ra cổng thành công. Lệnh chuyển sang trạng thái GATE_CHECKED.",
                    status = updatedJob.Status,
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

    public class EirItemRequest
    {
        public string DamageType { get; set; } = string.Empty;
        public string? Description { get; set; }
        public int? ImageIndex { get; set; }
    }

    public class GateCheckInRequest
    {
        public Guid JobId { get; set; }
        public string? SealNo { get; set; }
        public string? LicensePlate { get; set; }
        public string? EirsJson { get; set; }
        public List<IFormFile>? EirImages { get; set; }
    }

    public class GateCheckOutRequest
    {
        public Guid JobId { get; set; }
        public IFormFile? Signature { get; set; }
        public string? EirsJson { get; set; }
        public List<IFormFile>? EirImages { get; set; }
    }
}
