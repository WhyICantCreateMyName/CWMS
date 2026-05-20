using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.AspNetCore.SignalR;
using CWMS_API.Models;
using CWMS_API.Utils;
using CWMS_API.Hubs;

namespace CWMS_API.Services
{
    public class JobOrders
    {
        private readonly DBContext _context;
        private readonly NotificationService _notificationService;
        private readonly EmailService _emailService;
        private readonly IHubContext<DriverHub> _hubContext;
        private readonly YardPlanningService _yardPlanningService;
        private readonly int _maxLimit;

        public JobOrders(
            DBContext context,
            IConfiguration config,
            NotificationService notificationService,
            EmailService emailService,
            IHubContext<DriverHub> _driverHub,
            YardPlanningService yardPlanningService)
        {
            _context = context;
            _notificationService = notificationService;
            _emailService = emailService;
            _hubContext = _driverHub;
            _yardPlanningService = yardPlanningService;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        private async Task TriggerNotification(Guid? driverId, JobOrder job)
        {
            if (!driverId.HasValue) return;

            var driver = await _context.Users.FindAsync(driverId);
            if (driver == null) return;

            if (!string.IsNullOrEmpty(driver.DeviceToken))
            {
                await _notificationService.SendDataNotificationAsync(driver.DeviceToken, new Dictionary<string, string>
                {
                    { "type", "NEW_JOB" },
                    { "jobId", job.JobId.ToString() },
                    { "jobType", job.JobType },
                    { "container", job.IsoCode },
                    { "title", "Lệnh điều xe mới" },
                    { "message", $"Bạn có lệnh {job.JobType} mới cho container {job.IsoCode}" }
                });
            }
        }

        public async Task NotifyJobUpdate(Guid jobId, string status, string updateType, Guid? driverId = null)
        {
            var payload = new
            {
                JobId = jobId,
                Status = status,
                UpdateType = updateType,
                Timestamp = DateTime.UtcNow
            };

            await _hubContext.Clients.Group("Screen_JobOrder").SendAsync("JobOrderUpdated", payload);

            if (driverId.HasValue)
            {
                await _hubContext.Clients.Group($"Driver_{driverId}").SendAsync("JobStatusChanged", payload);
            }
        }

        public async Task<(int total, List<JobOrder> items)> GetJobOrdersAsync(
            int page,
            int limit,
            string? isoCode,
            Guid? driverId,
            string? status,
            int? blockId)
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
                var statuses = status.Split(',').Select(s => s.Trim().ToUpper()).ToList();
                query = query.Where(j => statuses.Contains(j.Status ?? ""));
            }

            if (blockId.HasValue)
            {
                query = query.Where(j => j.BlockId == blockId);
            }

            var total = await query.CountAsync();
            var items = await query
                .OrderByDescending(j => j.CreateAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            return (total, items);
        }

        public async Task<JobOrder> GetJobOrderByIdAsync(Guid id)
        {
            var jobOrder = await _context.JobOrders
                .Include(j => j.IsoCodeNavigation)
                .Include(j => j.Driver)
                .Include(j => j.Vehicle)
                .Include(j => j.Contract)
                .Include(j => j.Block)
                .FirstOrDefaultAsync(j => j.JobId == id);

            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            return jobOrder;
        }

        public async Task<JobOrder> CreateJobOrderAsync(JobOrder jobOrder, string? sizeType, decimal? maxPayload, decimal? tareWeight)
        {
            var container = await _context.Containers.FirstOrDefaultAsync(c => c.IsoCode == jobOrder.IsoCode);
            if (container == null)
            {
                if (jobOrder.JobType == JobOrderType.GATEIN)
                {
                    container = new Container
                    {
                        IsoCode = jobOrder.IsoCode,
                        SizeType = sizeType ?? "20G1",
                        MaxPayload = maxPayload ?? 30480,
                        TareWeight = tareWeight ?? 2250,
                        Status = "Available",
                        State = "Stacking"
                    };
                    _context.Containers.Add(container);
                }
                else
                {
                    throw new AppException("Không tìm thấy Container (chỉ tự động tạo đối với lệnh GateIn).", System.Net.HttpStatusCode.NotFound);
                }
            }

            if (jobOrder.DriverId.HasValue && !await _context.Users.AnyAsync(u => u.UserId == jobOrder.DriverId))
            {
                throw new AppException("Không tìm thấy tài xế.", System.Net.HttpStatusCode.NotFound);
            }

            if (jobOrder.VehicleId.HasValue && !await _context.Vehicles.AnyAsync(v => v.VehicleId == jobOrder.VehicleId))
            {
                throw new AppException("Không tìm thấy phương tiện.", System.Net.HttpStatusCode.NotFound);
            }

            string? verificationCode = null;
            if (!jobOrder.DriverId.HasValue)
            {
                verificationCode = "CWMS-" + Guid.NewGuid().ToString("N").Substring(0, 8).ToUpper();
                jobOrder.VerificationCode = verificationCode;
            }

            jobOrder.JobId = Guid.NewGuid();
            jobOrder.Status = JobOrderStatus.PENDING;

            _context.JobOrders.Add(jobOrder);
            await _context.SaveChangesAsync();

            if (jobOrder.DriverId.HasValue)
            {
                await TriggerNotification(jobOrder.DriverId, jobOrder);
            }
            else if (jobOrder.ContractId.HasValue && verificationCode != null)
            {
                var contract = await _context.Contracts.Include(c => c.Customer).FirstOrDefaultAsync(c => c.ContractId == jobOrder.ContractId);
                if (contract != null && contract.Customer != null && !string.IsNullOrEmpty(contract.Customer.Email))
                {
                    _ = _emailService.SendVerificationCodeEmailAsync(contract.Customer.Email, contract.Customer.CompanyName, verificationCode, jobOrder.IsoCode);
                }
            }

            await NotifyJobUpdate(jobOrder.JobId, jobOrder.Status, "Created", jobOrder.DriverId);

            return jobOrder;
        }

        public async Task UpdateJobOrderAsync(Guid id, JobOrder request)
        {
            var jobOrder = await _context.JobOrders.FindAsync(id);
            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            if (request.IsoCode != null && !await _context.Containers.AnyAsync(c => c.IsoCode == request.IsoCode))
                throw new AppException("Không tìm thấy Container.", System.Net.HttpStatusCode.NotFound);
            if (request.DriverId.HasValue && !await _context.Users.AnyAsync(u => u.UserId == request.DriverId))
                throw new AppException("Không tìm thấy tài xế.", System.Net.HttpStatusCode.NotFound);
            if (request.VehicleId.HasValue && !await _context.Vehicles.AnyAsync(v => v.VehicleId == request.VehicleId))
                throw new AppException("Không tìm thấy phương tiện.", System.Net.HttpStatusCode.NotFound);

            if (request.IsoCode != null) jobOrder.IsoCode = request.IsoCode;
            if (request.DriverId != null) jobOrder.DriverId = request.DriverId;
            if (request.VehicleId != null) jobOrder.VehicleId = request.VehicleId;
            if (request.JobType != null) jobOrder.JobType = request.JobType.ToUpper();
            if (request.YardId.HasValue) jobOrder.YardId = request.YardId;
            if (request.BlockId.HasValue) jobOrder.BlockId = request.BlockId;
            if (request.ContractId.HasValue) jobOrder.ContractId = request.ContractId;
            if (request.CargoWeight.HasValue) jobOrder.CargoWeight = request.CargoWeight;
            if (request.OccupiedPos != null) jobOrder.OccupiedPos = request.OccupiedPos;
            jobOrder.IsReefer = request.IsReefer;
            if (request.TypeId.HasValue) jobOrder.TypeId = request.TypeId;
            if (request.EPodUrl != null) jobOrder.EPodUrl = request.EPodUrl;
            if (request.StartLat.HasValue) jobOrder.StartLat = request.StartLat;
            if (request.StartLng.HasValue) jobOrder.StartLng = request.StartLng;
            if (request.StartName != null) jobOrder.StartName = request.StartName;
            if (request.EndLat.HasValue) jobOrder.EndLat = request.EndLat;
            if (request.EndLng.HasValue) jobOrder.EndLng = request.EndLng;
            if (request.EndName != null) jobOrder.EndName = request.EndName;
            if (request.RouteGeometry != null) jobOrder.RouteGeometry = request.RouteGeometry;
            if (request.StorageDeadline.HasValue) jobOrder.StorageDeadline = request.StorageDeadline;

            await _context.SaveChangesAsync();
            await NotifyJobUpdate(jobOrder.JobId, jobOrder.Status ?? "PENDING", "Updated", jobOrder.DriverId);
        }

        public async Task AcceptJobAsync(Guid id)
        {
            var jobOrder = await _context.JobOrders.FindAsync(id);
            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            if (jobOrder.Status != JobOrderStatus.PENDING)
            {
                throw new AppException("Chỉ có thể nhận lệnh khi trạng thái đang là PENDING.", System.Net.HttpStatusCode.BadRequest);
            }

            jobOrder.Status = JobOrderStatus.IN_PROGRESS;
            await _context.SaveChangesAsync();
            await NotifyJobUpdate(jobOrder.JobId, jobOrder.Status, "Accepted", jobOrder.DriverId);
        }

        public async Task GateCheckAsync(Guid id)
        {
            var jobOrder = await _context.JobOrders.FindAsync(id);
            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            if (jobOrder.Status != JobOrderStatus.IN_PROGRESS)
            {
                throw new AppException("Lệnh phải đang ở trạng thái IN_PROGRESS để xác nhận cổng.", System.Net.HttpStatusCode.BadRequest);
            }

            jobOrder.Status = JobOrderStatus.GATE_CHECKED;

            if (jobOrder.JobType == JobOrderType.GATEIN && string.IsNullOrEmpty(jobOrder.OccupiedPos) && jobOrder.YardId.HasValue)
            {
                var suggestedSlot = await _yardPlanningService.GetOptimalSlot(
                    jobOrder.IsoCode,
                    jobOrder.CargoWeight ?? 0,
                    jobOrder.YardId.Value
                );

                if (suggestedSlot != null)
                {
                    jobOrder.BlockId = suggestedSlot.BlockId;
                    jobOrder.OccupiedPos = JsonSerializer.Serialize(new
                    {
                        bay = suggestedSlot.Bay,
                        row = suggestedSlot.Row,
                        tier = suggestedSlot.Tier
                    });
                }
            }

            await _context.SaveChangesAsync();
            await NotifyJobUpdate(jobOrder.JobId, jobOrder.Status, "GateChecked", jobOrder.DriverId);
        }

        public async Task YardCheckAsync(Guid id)
        {
            var jobOrder = await _context.JobOrders.FindAsync(id);
            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            if (jobOrder.Status != JobOrderStatus.IN_PROGRESS)
            {
                throw new AppException("Lệnh phải đang ở trạng thái IN_PROGRESS để xác nhận tại bãi.", System.Net.HttpStatusCode.BadRequest);
            }

            jobOrder.Status = JobOrderStatus.YARD_CHECKED;
            await _context.SaveChangesAsync();
            await NotifyJobUpdate(jobOrder.JobId, jobOrder.Status, "YardChecked", jobOrder.DriverId);
        }

        public async Task<Guid?> CompleteJobAsync(Guid id)
        {
            var jobOrder = await _context.JobOrders.FindAsync(id);
            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            if (jobOrder.JobType == JobOrderType.GATEIN && jobOrder.Status != JobOrderStatus.GATE_CHECKED)
                throw new AppException("Lệnh GATEIN phải đi qua cổng (GATE_CHECKED) trước khi hoàn thành.", System.Net.HttpStatusCode.BadRequest);
            if (jobOrder.JobType == JobOrderType.GATEOUT && jobOrder.Status != JobOrderStatus.YARD_CHECKED)
                throw new AppException("Lệnh GATEOUT phải được gắp ở bãi (YARD_CHECKED) trước khi hoàn thành.", System.Net.HttpStatusCode.BadRequest);
            if (jobOrder.Status == JobOrderStatus.COMPLETED)
                throw new AppException("Lệnh đã hoàn thành rồi.", System.Net.HttpStatusCode.BadRequest);

            Guid? exportedLedgerId = null;
            var now = DateTime.UtcNow;  // Single timestamp for the whole operation

            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                jobOrder.CompletedAt = now;
                jobOrder.Status = JobOrderStatus.COMPLETED;

                if (jobOrder.JobType == JobOrderType.GATEIN)
                {
                    if (jobOrder.BlockId == null || jobOrder.ContractId == null)
                        throw new AppException("Lệnh GateIn cần có Block và Contract để hoàn thành.", System.Net.HttpStatusCode.BadRequest);

                    _context.InventoryLedgers.Add(new InventoryLedger
                    {
                        LedgerId = Guid.NewGuid(),
                        IsoCode = jobOrder.IsoCode,
                        BlockId = jobOrder.BlockId.Value,
                        YardId = jobOrder.YardId,
                        ContractId = jobOrder.ContractId.Value,
                        JobId = jobOrder.JobId,
                        OccupiedPos = jobOrder.OccupiedPos,
                        CargoWeight = jobOrder.CargoWeight ?? 0m,
                        IsReefer = jobOrder.IsReefer,
                        TypeId = jobOrder.TypeId,
                        GateInTime = now,
                        Status = InventoryLedgerStatus.IN_YARD,
                        StorageDeadline = jobOrder.StorageDeadline
                    });
                }
                else if (jobOrder.JobType == JobOrderType.REPOSITION)
                {
                    var oldLedger = await _context.InventoryLedgers
                        .FirstOrDefaultAsync(l => l.IsoCode == jobOrder.IsoCode && l.Status == InventoryLedgerStatus.IN_YARD);

                    if (oldLedger != null)
                    {
                        oldLedger.Status = InventoryLedgerStatus.MOVED;
                        oldLedger.GateOutTime = now;
                    }

                    _context.InventoryLedgers.Add(new InventoryLedger
                    {
                        LedgerId = Guid.NewGuid(),
                        IsoCode = jobOrder.IsoCode,
                        BlockId = jobOrder.BlockId ?? 0,
                        YardId = jobOrder.YardId,
                        ContractId = oldLedger?.ContractId ?? jobOrder.ContractId ?? Guid.Empty,
                        JobId = jobOrder.JobId,
                        OccupiedPos = jobOrder.OccupiedPos,
                        CargoWeight = oldLedger?.CargoWeight ?? jobOrder.CargoWeight ?? 0m,
                        IsReefer = oldLedger?.IsReefer ?? jobOrder.IsReefer,
                        TypeId = oldLedger?.TypeId ?? jobOrder.TypeId,
                        GateInTime = now,
                        Status = InventoryLedgerStatus.IN_YARD
                    });
                }
                else if (jobOrder.JobType == JobOrderType.GATEOUT)
                {
                    var ledger = await _context.InventoryLedgers
                        .FirstOrDefaultAsync(l => l.IsoCode == jobOrder.IsoCode && l.GateOutTime == null);

                    if (ledger != null)
                    {
                        ledger.GateOutTime = now;
                        ledger.Status = InventoryLedgerStatus.EXPORTED;
                        exportedLedgerId = ledger.LedgerId;
                    }
                }

                var container = await _context.Containers.FirstOrDefaultAsync(c => c.IsoCode == jobOrder.IsoCode);
                if (container != null)
                {
                    container.State = "STACKED";
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }

            await NotifyJobUpdate(jobOrder.JobId, jobOrder.Status, "Completed", jobOrder.DriverId);
            return exportedLedgerId;
        }

        public async Task<JobOrder> VerifyCodeAsync(string code)
        {
            if (string.IsNullOrEmpty(code))
                throw new AppException("Vui lòng nhập mã xác nhận.");

            var job = await _context.JobOrders
                .Include(j => j.IsoCodeNavigation)
                .Include(j => j.Vehicle)
                .Include(j => j.Contract)
                    .ThenInclude(c => c.Customer)
                .FirstOrDefaultAsync(j => j.VerificationCode != null && j.VerificationCode == code
                    && (j.Status == JobOrderStatus.PENDING || j.Status == JobOrderStatus.IN_PROGRESS));

            if (job == null)
                throw new AppException("Mã xác nhận không hợp lệ hoặc lệnh đã được thực hiện.", System.Net.HttpStatusCode.NotFound);

            return job;
        }

        public async Task<JobOrder> GateCheckInAsync(Guid jobId, string? sealNo, string? licensePlate)
        {
            if (string.IsNullOrWhiteSpace(licensePlate))
                throw new AppException("Biển số xe đầu kéo không được để trống.");

            var job = await _context.JobOrders
                .Include(j => j.Vehicle)
                .FirstOrDefaultAsync(j => j.JobId == jobId);

            if (job == null)
                throw new AppException("Không tìm thấy lệnh.", System.Net.HttpStatusCode.NotFound);

            if (job.JobType != JobOrderType.GATEIN && job.JobType != JobOrderType.GATEOUT)
                throw new AppException("Lệnh này không phải là lệnh nhập/xuất bãi.");

            if (job.JobType == JobOrderType.GATEIN && string.IsNullOrWhiteSpace(sealNo))
                throw new AppException("Số kẹp chì không được để trống.");

            if (job.JobType == JobOrderType.GATEOUT)
            {
                if (job.Status != JobOrderStatus.PENDING)
                    throw new AppException("Lệnh xuất bãi phải đang ở trạng thái PENDING để vào cổng.");
                job.Status = JobOrderStatus.IN_PROGRESS;
            }
            else
            {
                job.Status = JobOrderStatus.GATE_CHECKED;
            }

            job.SealNo = sealNo;

            if (!string.IsNullOrEmpty(licensePlate) && job.VehicleId == null)
            {
                var normalizedPlate = licensePlate.Replace("-", "").Replace(".", "").Replace(" ", "").Trim().ToUpper();
                var vehicle = await _context.Vehicles
                    .FirstOrDefaultAsync(v => v.LicensePlate.Replace("-", "").Replace(".", "").Replace(" ", "").ToUpper() == normalizedPlate);
                if (vehicle != null) job.VehicleId = vehicle.VehicleId;
            }

            if (job.JobType == JobOrderType.GATEIN && string.IsNullOrEmpty(job.OccupiedPos) && job.YardId.HasValue)
            {
                var suggestedSlot = await _yardPlanningService.GetOptimalSlot(
                    job.IsoCode,
                    job.CargoWeight ?? 0,
                    job.YardId.Value
                );

                if (suggestedSlot != null)
                {
                    job.BlockId = suggestedSlot.BlockId;
                    job.OccupiedPos = JsonSerializer.Serialize(new
                    {
                        bay = suggestedSlot.Bay,
                        row = suggestedSlot.Row,
                        tier = suggestedSlot.Tier
                    });
                }
            }

            await _context.SaveChangesAsync();
            await NotifyJobUpdate(job.JobId, job.Status, "GateCheckedIn", job.DriverId);
            return job;
        }

        public async Task DeleteJobOrderAsync(Guid id)
        {
            var jobOrder = await _context.JobOrders.FindAsync(id);
            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            jobOrder.Status = JobOrderStatus.CANCELLED;
            await _context.SaveChangesAsync();
            await NotifyJobUpdate(id, JobOrderStatus.CANCELLED, "Deleted", jobOrder.DriverId);
        }
    }
}
