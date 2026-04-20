using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using CWMS_API.Hubs;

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
    }

    [Route("job-order")]
    [ApiController]
    [Authorize(Roles = "Admin,Dispatcher,Driver")]
    public class JobOrdersController : ControllerBase
    {
        private readonly DBContext _context;
        private readonly CWMS_API.Services.NotificationService _notificationService;
        private readonly IHubContext<DriverHub> _hubContext;
        private readonly int _maxLimit;
        private readonly string[] _validJobTypes = { "GateIn", "GateOut", "InternalMove" };
        private readonly string[] _validStatuses = { "Pending", "InProgress", "Completed", "Cancelled" };

        public JobOrdersController(
            DBContext context,
            IConfiguration config,
            CWMS_API.Services.NotificationService notificationService,
            IHubContext<DriverHub> hubContext)
        {
            _context = context;
            _notificationService = notificationService;
            _hubContext = hubContext;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        private async Task TriggerNotification(Guid? driverId, JobOrder job)
        {
            if (!driverId.HasValue) return;

            var driver = await _context.Users.FindAsync(driverId);
            if (driver == null) return;

            // Send FCM (For both foreground and background handling)
            if (!string.IsNullOrEmpty(driver.DeviceToken))
            {
                await _notificationService.SendDataNotificationAsync(driver.DeviceToken, new Dictionary<string, string>
                {
                    { "type", "NEW_JOB" },
                    { "jobId", job.JobId.ToString() },
                    { "jobType", job.JobType },
                    { "container", job.IsoCode },
                    { "message", $"You have a new {job.JobType} task for container {job.IsoCode}" }
                });
            }
        }

        private async Task NotifyJobUpdate(Guid jobId, string status, string updateType)
        {
            await _hubContext.Clients.Group("Screen_JobOrder").SendAsync("JobOrderUpdated", new
            {
                JobId = jobId,
                Status = status,
                UpdateType = updateType,
                Timestamp = DateTime.UtcNow
            });
            Console.WriteLine($"[SignalR] Broadcasted JobUpdate: {jobId} ({status}) to Screen_JobOrder");
        }

        [HttpGet]
        public async Task<IActionResult> GetJobOrders(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? isoCode = null,
            [FromQuery] Guid? driverId = null,
            [FromQuery] string? status = null)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.JobOrders
                .Include(j => j.IsoCodeNavigation)
                .Include(j => j.Driver)
                .Include(j => j.Vehicle)
                .Include(j => j.Contract)
                .Include(j => j.Block)
                .AsQueryable();

            if (!string.IsNullOrEmpty(isoCode))
            {
                query = query.Where(j => j.IsoCode == isoCode);
            }

            if (driverId.HasValue)
            {
                query = query.Where(j => j.DriverId == driverId);
            }

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(j => j.Status == status);
            }

            var total = await query.CountAsync();
            var items = await query
                .OrderByDescending(j => j.CreateAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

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
                Container = j.IsoCodeNavigation,
                j.Driver,
                j.Vehicle,
                j.Contract,
                j.Block
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetJobOrderById(Guid id)
        {
            var jobOrder = await _context.JobOrders
                .Include(j => j.IsoCodeNavigation)
                .Include(j => j.Driver)
                .Include(j => j.Vehicle)
                .Include(j => j.Contract)
                .Include(j => j.Block)
                .FirstOrDefaultAsync(j => j.JobId == id);

            if (jobOrder == null) return NotFound(new { message = "Job order not found" });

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
                Container = jobOrder.IsoCodeNavigation,
                jobOrder.Driver,
                jobOrder.Vehicle,
                jobOrder.Contract,
                jobOrder.Block
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateJobOrder([FromBody] CreateJobOrderRequest request)
        {
            if (!_validJobTypes.Contains(request.JobType))
            {
                return BadRequest(new { message = "Invalid job type. Must be GateIn, GateOut, or InternalMove." });
            }

            try
            {
                var container = await _context.Containers.FirstOrDefaultAsync(c => c.IsoCode == request.IsoCode);

                if (container == null)
                {
                    if (request.JobType == "GateIn")
                    {
                        container = new Container
                        {
                            IsoCode = request.IsoCode,
                            SizeType = request.SizeType ?? "20G1",
                            MaxPayload = request.MaxPayload ?? 30480,
                            TareWeight = request.TareWeight ?? 2250,
                            Status = "Available",
                            State = "Stacking"
                        };
                        _context.Containers.Add(container);
                    }
                    else
                    {
                        return BadRequest(new { message = "Container not found. Auto-creation only allowed for GateIn." });
                    }
                }

                if (request.DriverId.HasValue && !await _context.Users.AnyAsync(u => u.UserId == request.DriverId))
                {
                    return BadRequest(new { message = "Driver not found" });
                }

                if (request.VehicleId.HasValue && !await _context.Vehicles.AnyAsync(v => v.VehicleId == request.VehicleId))
                {
                    return BadRequest(new { message = "Vehicle not found" });
                }

                var jobOrder = new JobOrder
                {
                    JobId = Guid.NewGuid(),
                    IsoCode = request.IsoCode,
                    DriverId = request.DriverId,
                    VehicleId = request.VehicleId,
                    YardId = request.YardId,
                    BlockId = request.BlockId,
                    ContractId = request.ContractId,
                    CargoWeight = request.CargoWeight,
                    OccupiedPos = request.OccupiedPos,
                    JobType = request.JobType,
                    Status = "Pending"
                };

                _context.JobOrders.Add(jobOrder);
                await _context.SaveChangesAsync();

                await TriggerNotification(jobOrder.DriverId, jobOrder);
                await NotifyJobUpdate(jobOrder.JobId, jobOrder.Status, "Created");

                return Ok(new { message = "Job order created successfully", jobId = jobOrder.JobId });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateJobOrder(Guid id, [FromBody] UpdateJobOrderRequest request)
        {
            if (request.JobType != null && !_validJobTypes.Contains(request.JobType))
            {
                return BadRequest(new { message = "Invalid job type. Must be GateIn, GateOut, or InternalMove." });
            }

            if (request.Status != null && !_validStatuses.Contains(request.Status))
            {
                return BadRequest(new { message = "Invalid status. Must be Pending, InProgress, Completed, or Cancelled." });
            }

            try
            {
                var jobOrder = await _context.JobOrders.FindAsync(id);
                if (jobOrder == null) return NotFound(new { message = "Job order not found" });

                // Logic sync from sp_put_job_order validation:
                if (request.IsoCode != null && !await _context.Containers.AnyAsync(c => c.IsoCode == request.IsoCode))
                {
                    return BadRequest(new { message = "Container not found" });
                }

                if (request.DriverId.HasValue && !await _context.Users.AnyAsync(u => u.UserId == request.DriverId))
                {
                    return BadRequest(new { message = "Driver not found" });
                }

                if (request.VehicleId.HasValue && !await _context.Vehicles.AnyAsync(v => v.VehicleId == request.VehicleId))
                {
                    return BadRequest(new { message = "Vehicle not found" });
                }

                if (request.IsoCode != null) jobOrder.IsoCode = request.IsoCode;
                if (request.DriverId != null) jobOrder.DriverId = request.DriverId;
                if (request.VehicleId != null) jobOrder.VehicleId = request.VehicleId;
                if (request.JobType != null) jobOrder.JobType = request.JobType;
                if (request.YardId.HasValue) jobOrder.YardId = request.YardId;
                if (request.BlockId.HasValue) jobOrder.BlockId = request.BlockId;
                if (request.ContractId.HasValue) jobOrder.ContractId = request.ContractId;
                if (request.CargoWeight.HasValue) jobOrder.CargoWeight = request.CargoWeight;
                if (request.OccupiedPos != null) jobOrder.OccupiedPos = request.OccupiedPos;

                // Timestamp logic sync:
                if (request.Status == "Completed" && jobOrder.Status != "Completed")
                {
                    using (var transaction = await _context.Database.BeginTransactionAsync())
                    {
                        try
                        {
                            jobOrder.CompletedAt = DateTime.UtcNow;
                            jobOrder.Status = "Completed";

                            // Create Inventory Ledger record
                            var ledger = new InventoryLedger
                            {
                                LedgerId = Guid.NewGuid(),
                                JobId = jobOrder.JobId,
                                IsoCode = jobOrder.IsoCode,
                                YardId = jobOrder.YardId,
                                BlockId = jobOrder.BlockId ?? 0,
                                ContractId = jobOrder.ContractId ?? Guid.Empty,
                                CargoWeight = jobOrder.CargoWeight ?? 0,
                                OccupiedPos = jobOrder.OccupiedPos,
                                GateInTime = DateTime.UtcNow,
                                Status = "Stored"
                            };

                            _context.InventoryLedgers.Add(ledger);

                            // Update container state if needed
                            var container = await _context.Containers.FirstOrDefaultAsync(c => c.IsoCode == jobOrder.IsoCode);
                            if (container != null)
                            {
                                container.State = "Stacked";
                            }

                            await _context.SaveChangesAsync();
                            await transaction.CommitAsync();
                        }
                        catch
                        {
                            await transaction.RollbackAsync();
                            throw;
                        }
                    }
                }
                else
                {
                    if (request.Status != null) jobOrder.Status = request.Status;
                    if (request.EPodUrl != null) jobOrder.EPodUrl = request.EPodUrl;
                    await _context.SaveChangesAsync();
                }

                await NotifyJobUpdate(jobOrder.JobId, jobOrder.Status, "Updated");

                return Ok(new { message = "Job order updated successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteJobOrder(Guid id)
        {
            try
            {
                var jobOrder = await _context.JobOrders.FindAsync(id);
                if (jobOrder == null) return NotFound(new { message = "Job order not found" });

                jobOrder.Status = "Cancelled";
                await _context.SaveChangesAsync();
                await NotifyJobUpdate(id, "Cancelled", "Deleted");

                return Ok(new { message = "Job order cancelled successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}