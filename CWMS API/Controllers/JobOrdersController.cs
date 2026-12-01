using CWMS_API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CWMS_API.Utils;
using CWMS_API.Services;

namespace CWMS_API.Controllers
{
    public class CreateJobOrderRequest
    {
        public string IsoCode { get; set; } = string.Empty;
        public Guid? DriverId { get; set; }
        public string JobType { get; set; } = string.Empty;
        public string? SizeType { get; set; }
        public decimal? MaxPayload { get; set; }
        public decimal? TareWeight { get; set; }
        public int? YardId { get; set; }
        public int? BlockId { get; set; }
        public Guid? ContractId { get; set; }
        public decimal? CargoWeight { get; set; }
        public string? OccupiedPos { get; set; }
        public bool IsReefer { get; set; } = false;
        public short? TypeId { get; set; }
        public decimal? StartLat { get; set; }
        public decimal? StartLng { get; set; }
        public string? StartName { get; set; }
        public decimal? EndLat { get; set; }
        public decimal? EndLng { get; set; }
        public string? EndName { get; set; }
        public string? RouteGeometry { get; set; }
        public double? RouteDistanceM { get; set; }
        public DateTime? StorageDeadline { get; set; }
    }

    public class UpdateJobOrderRequest
    {
        public string? IsoCode { get; set; }
        public Guid? DriverId { get; set; }
        public string? JobType { get; set; }
        public string? Status { get; set; }
        public string? EPodUrl { get; set; }
        public int? YardId { get; set; }
        public int? BlockId { get; set; }
        public Guid? ContractId { get; set; }
        public decimal? CargoWeight { get; set; }
        public string? OccupiedPos { get; set; }
        public bool? IsReefer { get; set; }
        public short? TypeId { get; set; }
        public decimal? StartLat { get; set; }
        public decimal? StartLng { get; set; }
        public string? StartName { get; set; }
        public decimal? EndLat { get; set; }
        public decimal? EndLng { get; set; }
        public string? EndName { get; set; }
        public string? RouteGeometry { get; set; }
        public double? RouteDistanceM { get; set; }
        public DateTime? StorageDeadline { get; set; }
    }

    [Route("job-order")]
    [ApiController]
    [Authorize(Roles = "Admin,Dispatcher,Driver,Gatekeeper")]
    public class JobOrdersController : ControllerBase
    {
        private readonly Services.JobOrders _jobService;
        private readonly Services.Invoices _invoiceService;
        private readonly string[] _validJobTypes = JobOrderType.All;

        public JobOrdersController(Services.JobOrders jobService, Services.Invoices invoiceService)
        {
            _jobService = jobService;
            _invoiceService = invoiceService;
        }

        [HttpGet]
        public async Task<IActionResult> GetJobOrders(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? isoCode = null,
            [FromQuery] Guid? driverId = null,
            [FromQuery] string? status = null,
            [FromQuery] int? blockId = null)
        {
            var (total, items) = await _jobService.GetJobOrdersAsync(page, limit, keyword, isoCode, driverId, status, blockId);

            var formattedItems = items.Select(j => new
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
                j.IsoCode,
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
                    IdNumber = j.Driver.IsInternal ? null : j.Driver.IdNumber,
                    UserId = j.Driver.IsInternal ? j.Driver.UserId : null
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
                },
                JobProgresses = j.JobProgresses.Select(p => new
                {
                    p.ProgressId,
                    p.JobId,
                    p.Status,
                    p.CompletedAt
                }).OrderBy(p => p.CompletedAt).ToList()
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetJobOrderById(Guid id)
        {
            var jobOrder = await _jobService.GetJobOrderByIdAsync(id);

            return Ok(new
            {
                jobOrder.JobId,
                jobOrder.JobType,
                jobOrder.Status,
                jobOrder.EPodUrl,
                jobOrder.CompletedAt,
                jobOrder.YardId,
                jobOrder.BlockId,
                jobOrder.ContractId,
                jobOrder.CargoWeight,
                jobOrder.OccupiedPos,
                jobOrder.IsReefer,
                jobOrder.TypeId,
                jobOrder.StartLat,
                jobOrder.StartLng,
                jobOrder.StartName,
                jobOrder.EndLat,
                jobOrder.EndLng,
                jobOrder.EndName,
                jobOrder.RouteGeometry,
                jobOrder.IsoCode,
                Container = jobOrder.IsoCodeNavigation == null ? null : new
                {
                    jobOrder.IsoCodeNavigation.IsoCode,
                    jobOrder.IsoCodeNavigation.SizeType,
                    jobOrder.IsoCodeNavigation.MaxPayload,
                    jobOrder.IsoCodeNavigation.Status
                },
                Driver = jobOrder.Driver == null ? null : new
                {
                    jobOrder.Driver.DriverId,
                    jobOrder.Driver.IsInternal,
                    FullName = jobOrder.Driver.IsInternal ? jobOrder.Driver.User!.FullName : jobOrder.Driver.FullName,
                    Phone = jobOrder.Driver.IsInternal ? jobOrder.Driver.User!.Phone : jobOrder.Driver.Phone,
                    IdNumber = jobOrder.Driver.IsInternal ? null : jobOrder.Driver.IdNumber,
                    UserId = jobOrder.Driver.IsInternal ? jobOrder.Driver.UserId : null
                },
                Vehicle = jobOrder.Driver?.Vehicle == null ? null : new
                {
                    jobOrder.Driver.Vehicle.VehicleId,
                    jobOrder.Driver.Vehicle.LicensePlate,
                    jobOrder.Driver.Vehicle.VehicleType
                },
                Contract = jobOrder.Contract == null ? null : new
                {
                    jobOrder.Contract.ContractId,
                    jobOrder.Contract.ContractNumber
                },
                Block = jobOrder.Block == null ? null : new
                {
                    jobOrder.Block.BlockId,
                    jobOrder.Block.BlockName
                },
                JobProgresses = jobOrder.JobProgresses.Select(p => new
                {
                    p.ProgressId,
                    p.JobId,
                    p.Status,
                    p.CompletedAt
                }).OrderBy(p => p.CompletedAt).ToList()
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateJobOrder([FromBody] CreateJobOrderRequest request)
        {
            if (!_validJobTypes.Contains(request.JobType))
            {
                throw new AppException("Loại lệnh không hợp lệ.", System.Net.HttpStatusCode.BadRequest);
            }

            try
            {
                var jobOrder = new JobOrder
                {
                    IsoCode = request.IsoCode,
                    DriverId = request.DriverId,
                    YardId = request.YardId,
                    BlockId = request.BlockId,
                    ContractId = request.ContractId,
                    CargoWeight = request.CargoWeight,
                    OccupiedPos = request.OccupiedPos,
                    IsReefer = request.IsReefer,
                    TypeId = request.TypeId,
                    JobType = request.JobType.ToUpper(),
                    StartLat = request.StartLat,
                    StartLng = request.StartLng,
                    StartName = request.StartName,
                    EndLat = request.EndLat,
                    EndLng = request.EndLng,
                    EndName = request.EndName,
                    RouteGeometry = request.RouteGeometry,
                    RouteDistanceM = request.RouteDistanceM
                };

                var created = await _jobService.CreateJobOrderAsync(jobOrder, request.SizeType, request.MaxPayload, request.TareWeight);
                return Ok(new { message = "Thêm mới lệnh công việc thành công", jobId = created.JobId });
            }
            catch (AppException)
            {
                throw;
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi tạo lệnh công việc: " + ex.Message);
            }
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> UpdateJobOrder(Guid id, [FromBody] UpdateJobOrderRequest request)
        {
            try
            {
                var jobOrder = new JobOrder
                {
                    IsoCode = request.IsoCode,
                    DriverId = request.DriverId,
                    JobType = request.JobType,
                    YardId = request.YardId,
                    BlockId = request.BlockId,
                    ContractId = request.ContractId,
                    CargoWeight = request.CargoWeight,
                    OccupiedPos = request.OccupiedPos,
                    IsReefer = request.IsReefer ?? false,
                    TypeId = request.TypeId,
                    EPodUrl = request.EPodUrl,
                    StartLat = request.StartLat,
                    StartLng = request.StartLng,
                    StartName = request.StartName,
                    EndLat = request.EndLat,
                    EndLng = request.EndLng,
                    EndName = request.EndName,
                    RouteGeometry = request.RouteGeometry,
                    RouteDistanceM = request.RouteDistanceM
                };

                await _jobService.UpdateJobOrderAsync(id, jobOrder);
                return Ok(new { message = "Cập nhật lệnh công việc thành công" });
            }
            catch (AppException)
            {
                throw;
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi cập nhật lệnh công việc: " + ex.Message);
            }
        }

        [HttpPatch("{id}/accept")]
        [Authorize(Roles = "Admin,Dispatcher,Driver")]
        public async Task<IActionResult> AcceptJob(Guid id)
        {
            await _jobService.AcceptJobAsync(id);
            return Ok(new { message = "Đã nhận lệnh thành công." });
        }

        [HttpPatch("{id}/pickup")]
        [Authorize(Roles = "Admin,Dispatcher,Driver")]
        public async Task<IActionResult> PickUpJob(Guid id)
        {
            await _jobService.PickUpJobAsync(id);
            return Ok(new { message = "Xác nhận đã lấy container thành công." });
        }
        [HttpPatch("{id}/gate-check")]
        [Authorize(Roles = "Admin,Gatekeeper")]
        public async Task<IActionResult> GateCheck(Guid id)
        {
            await _jobService.GateCheckAsync(id);
            return Ok(new { message = "Xác nhận tại cổng thành công." });
        }

        [HttpPatch("{id}/yard-check")]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> YardCheck(Guid id)
        {
            await _jobService.YardCheckAsync(id);
            return Ok(new { message = "Xác nhận tại bãi thành công." });
        }

        [HttpPatch("{id}/complete")]
        [Authorize(Roles = "Admin,Dispatcher,Gatekeeper,Driver")]
        public async Task<IActionResult> CompleteJob(Guid id, [FromForm] IFormFile? signature, [FromForm] string? signatureBase64)
        {
            var job = await _jobService.GetJobOrderByIdAsync(id);

            // Nếu lệnh đã ở trạng thái COMPLETED, chỉ cập nhật chữ ký/EPodUrl
            if (job.Status == JobOrderStatus.COMPLETED)
            {
                string? sigPath = null;
                if (signature != null)
                {
                    var ext = Path.GetExtension(signature.FileName);
                    var fileName = $"{id}{ext}";
                    await FileHelper.SaveFileAsync(signature, "", fileName);
                    sigPath = $"/{fileName}";
                }
                else if (!string.IsNullOrEmpty(signatureBase64))
                {
                    var fileName = $"{id}.png";
                    await FileHelper.SaveBase64FileAsync(signatureBase64, "", fileName);
                    sigPath = $"/{fileName}";
                }

                if (!string.IsNullOrEmpty(sigPath))
                {
                    await _jobService.UpdateEPodUrlAsync(id, sigPath);
                    return Ok(new { message = "Đã cập nhật chữ ký thành công." });
                }
                else
                {
                    throw new AppException("Lệnh đã hoàn thành rồi.", System.Net.HttpStatusCode.BadRequest);
                }
            }

            if (job.JobType == JobOrderType.GATEOUT && job.Driver?.IsInternal != true)
                throw new AppException(
                    "Lệnh xuất bãi (GATEOUT) của xe ngoài phải được xác nhận tại cổng qua màn hình bảo vệ. Không thể hoàn thành thủ công.",
                    System.Net.HttpStatusCode.BadRequest);

            string? finalSigPath = null;
            if (signature != null)
            {
                var ext = Path.GetExtension(signature.FileName);
                var fileName = $"{id}{ext}";
                await FileHelper.SaveFileAsync(signature, "", fileName);
                finalSigPath = $"/{fileName}";
            }
            else if (!string.IsNullOrEmpty(signatureBase64))
            {
                var fileName = $"{id}.png";
                await FileHelper.SaveBase64FileAsync(signatureBase64, "", fileName);
                finalSigPath = $"/{fileName}";
            }

            var exportedLedgerId = await _jobService.CompleteJobAsync(id);
            if (!string.IsNullOrEmpty(finalSigPath))
            {
                await _jobService.UpdateEPodUrlAsync(id, finalSigPath);
            }

            Invoice? invoice = null;
            if (exportedLedgerId.HasValue)
            {
                invoice = await _invoiceService.CreateInvoiceFromLedgerAsync(exportedLedgerId.Value);
            }

            return Ok(new 
            { 
                message = "Lệnh đã hoàn thành.", 
                invoiceId = invoice?.InvoiceId,
                invoiceNumber = invoice?.InvoiceNumber,
                totalAmount = invoice?.TotalAmount
            });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteJobOrder(Guid id)
        {
            await _jobService.DeleteJobOrderAsync(id);
            return Ok(new { message = "Hủy lệnh công việc thành công" });
        }

        /// <summary>GET /job-order/authorize?code= — Tài xế T3 tra thông tin lệnh trước khi khai báo</summary>
        [HttpGet("authorize")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAuthorizeInfo([FromQuery] string code)
        {
            var job = await _jobService.GetJobByVerificationCodeAsync(code);

            return Ok(new
            {
                job.JobId,
                job.JobType,
                job.IsoCode,
                job.CargoWeight,
                job.IsReefer,
                Container = job.IsoCodeNavigation == null ? null : new
                {
                    job.IsoCodeNavigation.IsoCode,
                    job.IsoCodeNavigation.SizeType,
                    job.IsoCodeNavigation.MaxPayload
                },
                CompanyName = job.Contract?.Customer?.CompanyName,
                YardName = job.Yard?.YardName,
                VerificationCode = job.VerificationCode,
                Status = job.JobProgresses
                    .OrderByDescending(p => p.CompletedAt)
                    .Select(p => p.Status)
                    .FirstOrDefault() ?? "PENDING",
                Driver = job.Driver == null ? null : new
                {
                    job.Driver.FullName,
                    job.Driver.Phone,
                    job.Driver.IdNumber,
                    LicensePlate = job.Driver.Vehicle?.LicensePlate,
                    VehicleType = job.Driver.Vehicle?.VehicleType
                }
            });
        }

        public class AuthorizeDriverRequest
        {
            public string Code { get; set; } = string.Empty;
            public string FullName { get; set; } = string.Empty;
            public string Phone { get; set; } = string.Empty;
            public string IdNumber { get; set; } = string.Empty;
            public string LicensePlate { get; set; } = string.Empty;
            public string VehicleType { get; set; } = string.Empty;
        }

        /// <summary>POST /job-order/authorize — Tài xế T3 khai báo thông tin và gắn vào lệnh</summary>
        [HttpPost("authorize")]
        [AllowAnonymous]
        public async Task<IActionResult> AuthorizeDriver([FromBody] AuthorizeDriverRequest request)
        {
            var job = await _jobService.AuthorizeDriverAsync(
                request.Code,
                request.FullName,
                request.Phone,
                request.IdNumber,
                request.LicensePlate,
                request.VehicleType);

            return Ok(new
            {
                message = "Khai báo thông tin thành công. Tài xế đã được gắn vào lệnh vận chuyển.",
                jobId = job.JobId,
                isoCode = job.IsoCode
            });
        }
    }
}