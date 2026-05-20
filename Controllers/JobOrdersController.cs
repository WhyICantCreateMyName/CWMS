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
        public int? VehicleId { get; set; }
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
        public DateTime? StorageDeadline { get; set; }
    }

    public class UpdateJobOrderRequest
    {
        public string? IsoCode { get; set; }
        public Guid? DriverId { get; set; }
        public int? VehicleId { get; set; }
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
        public DateTime? StorageDeadline { get; set; }
    }

    [Route("job-order")]
    [ApiController]
    [Authorize(Roles = "Admin,Dispatcher,Driver,Gatekeeper")]
    public class JobOrdersController : ControllerBase
    {
        private readonly Services.JobOrders _jobService;
        private readonly string[] _validJobTypes = JobOrderType.All;

        public JobOrdersController(Services.JobOrders jobService)
        {
            _jobService = jobService;
        }

        [HttpGet]
        public async Task<IActionResult> GetJobOrders(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? isoCode = null,
            [FromQuery] Guid? driverId = null,
            [FromQuery] string? status = null,
            [FromQuery] int? blockId = null)
        {
            var (total, items) = await _jobService.GetJobOrdersAsync(page, limit, isoCode, driverId, status, blockId);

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
                Container = j.IsoCodeNavigation == null ? null : new
                {
                    j.IsoCodeNavigation.IsoCode,
                    j.IsoCodeNavigation.SizeType,
                    j.IsoCodeNavigation.MaxPayload,
                    j.IsoCodeNavigation.State,
                    j.IsoCodeNavigation.Status
                },
                Driver = j.Driver == null ? null : new
                {
                    j.Driver.UserId,
                    j.Driver.FullName,
                    j.Driver.Phone,
                    j.Driver.LicenseClass
                },
                Vehicle = j.Vehicle == null ? null : new
                {
                    j.Vehicle.VehicleId,
                    j.Vehicle.LicensePlate,
                    j.Vehicle.VehicleType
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
                Container = jobOrder.IsoCodeNavigation == null ? null : new
                {
                    jobOrder.IsoCodeNavigation.IsoCode,
                    jobOrder.IsoCodeNavigation.SizeType,
                    jobOrder.IsoCodeNavigation.MaxPayload,
                    jobOrder.IsoCodeNavigation.State,
                    jobOrder.IsoCodeNavigation.Status
                },
                Driver = jobOrder.Driver == null ? null : new
                {
                    jobOrder.Driver.UserId,
                    jobOrder.Driver.FullName,
                    jobOrder.Driver.Phone,
                    jobOrder.Driver.LicenseClass
                },
                Vehicle = jobOrder.Vehicle == null ? null : new
                {
                    jobOrder.Vehicle.VehicleId,
                    jobOrder.Vehicle.LicensePlate,
                    jobOrder.Vehicle.VehicleType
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
                }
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
                    VehicleId = request.VehicleId,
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
                    RouteGeometry = request.RouteGeometry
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
                    VehicleId = request.VehicleId,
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
                    RouteGeometry = request.RouteGeometry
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
        [Authorize(Roles = "Admin,Dispatcher,Gatekeeper")]
        public async Task<IActionResult> CompleteJob(Guid id)
        {
            var job = await _jobService.GetJobOrderByIdAsync(id);

            if (job.JobType == JobOrderType.GATEOUT)
                throw new AppException(
                    "Lệnh xuất bãi (GATEOUT) phải được xác nhận tại cổng qua màn hình bảo vệ. Không thể hoàn thành thủ công.",
                    System.Net.HttpStatusCode.BadRequest);

            await _jobService.CompleteJobAsync(id);
            return Ok(new { message = "Lệnh đã hoàn thành." });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteJobOrder(Guid id)
        {
            await _jobService.DeleteJobOrderAsync(id);
            return Ok(new { message = "Hủy lệnh công việc thành công" });
        }
    }
}