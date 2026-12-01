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
using CWMS_API.Services;

namespace CWMS_API.Services
{
    public class JobOrders
    {
        private readonly DBContext _context;
        private readonly IConfiguration _config;
        private readonly NotificationService _notificationService;
        private readonly EmailService _emailService;
        private readonly IHubContext<DriverHub> _hubContext;
        private readonly YardPlanningService _yardPlanningService;
        private readonly int _maxLimit;
        private readonly string _portalBaseUrl;
        private readonly Auth _authService;

        public JobOrders(
            DBContext context,
            IConfiguration config,
            NotificationService notificationService,
            EmailService emailService,
            IHubContext<DriverHub> _driverHub,
            YardPlanningService yardPlanningService,
            Auth authService)
        {
            _context = context;
            _config = config;
            _notificationService = notificationService;
            _emailService = emailService;
            _hubContext = _driverHub;
            _yardPlanningService = yardPlanningService;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
            _portalBaseUrl = config["Portal:BaseUrl"] ?? "https://portal.thanhcanghaiphong.online";
            _authService = authService;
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
                var driver = await _context.Drivers.AsNoTracking().FirstOrDefaultAsync(d => d.DriverId == driverId.Value);
                if (driver != null && driver.UserId.HasValue)
                {
                    await _hubContext.Clients.Group($"Driver_{driver.UserId.Value}").SendAsync("JobStatusChanged", payload);
                }
            }
        }

        public async Task<(int total, List<JobOrder> items)> GetJobOrdersAsync(
            int page,
            int limit,
            string? keyword = null,
            string? isoCode = null,
            Guid? driverId = null,
            string? status = null,
            int? blockId = null)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.JobOrders.AsNoTracking();

            if (!string.IsNullOrEmpty(keyword))
            {
                var kw = keyword.Trim().ToLower();
                query = query.Where(j =>
                    j.IsoCode.ToLower().Contains(kw) ||
                    (j.Driver != null && (
                        (j.Driver.IsInternal && j.Driver.User != null && j.Driver.User.FullName.ToLower().Contains(kw)) ||
                        (!j.Driver.IsInternal && j.Driver.FullName != null && j.Driver.FullName.ToLower().Contains(kw))
                    )) ||
                    (j.Driver != null && j.Driver.Vehicle != null && j.Driver.Vehicle.LicensePlate.ToLower().Contains(kw)) ||
                    (j.Yard != null && j.Yard.YardName.ToLower().Contains(kw)) ||
                    (j.Block != null && j.Block.BlockName.ToLower().Contains(kw)) ||
                    (j.Contract != null && j.Contract.ContractNumber.ToLower().Contains(kw))
                );
            }

            if (!string.IsNullOrEmpty(isoCode))
            {
                query = query.Where(j => j.IsoCode == isoCode);
            }

            if (driverId.HasValue)
            {
                query = query.Where(j => j.DriverId == driverId);
            }

            if (blockId.HasValue)
            {
                query = query.Where(j => j.BlockId == blockId);
            }

            var total = await query.CountAsync();
            var items = await query
                .Include(j => j.IsoCodeNavigation)
                .Include(j => j.Driver)
                    .ThenInclude(d => d!.User)
                .Include(j => j.Driver)
                    .ThenInclude(d => d!.Vehicle)
                .Include(j => j.Contract)
                .Include(j => j.Block)
                .Include(j => j.Yard)
                .Include(j => j.JobProgresses)
                .AsSplitQuery()
                .OrderByDescending(j => j.CreateAt)
                .ToListAsync();

            if (!string.IsNullOrEmpty(status))
            {
                var allowedStatuses = status.Split(',').Select(s => s.Trim().ToUpperInvariant()).ToList();
                items = items.Where(j =>
                {
                    var latestStatus = (j.JobProgresses?.OrderByDescending(p => p.CompletedAt).FirstOrDefault()?.Status ?? "PENDING").ToUpperInvariant();
                    return allowedStatuses.Contains(latestStatus);
                }).ToList();
                total = items.Count;
            }

            items = items.Skip((page - 1) * limit).Take(limit).ToList();

            return (total, items);
        }

        public async Task<JobOrder> GetJobOrderByIdAsync(Guid id)
        {
            var jobOrder = await _context.JobOrders
                .Include(j => j.IsoCodeNavigation)
                .Include(j => j.Driver)
                    .ThenInclude(d => d!.User)
                .Include(j => j.Driver)
                    .ThenInclude(d => d!.Vehicle)
                .Include(j => j.Contract)
                .Include(j => j.Block)
                .Include(j => j.JobProgresses)
                .FirstOrDefaultAsync(j => j.JobId == id);

            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            return jobOrder;
        }

        public async Task<JobOrder> CreateJobOrderAsync(JobOrder jobOrder, string? sizeType, decimal? maxPayload, decimal? tareWeight)
        {
            var activeStatuses = new[] { JobOrderStatus.PENDING, JobOrderStatus.IN_PROGRESS, JobOrderStatus.PICKED_UP, JobOrderStatus.GATE_CHECKED };
            var hasActiveJob = await _context.JobOrders.AnyAsync(j => j.IsoCode == jobOrder.IsoCode && activeStatuses.Contains(j.JobProgresses.OrderByDescending(p => p.CompletedAt).Select(p => p.Status).FirstOrDefault() ?? "PENDING"));
            if (hasActiveJob)
            {
                throw new AppException("Container này đang có lệnh vận chuyển khác đang hoạt động.", System.Net.HttpStatusCode.BadRequest);
            }

            if (jobOrder.JobType == JobOrderType.GATEOUT)
            {
                var isInYard = await _context.InventoryLedgers.AnyAsync(l => l.IsoCode == jobOrder.IsoCode && l.Status == InventoryLedgerStatus.IN_YARD && l.GateOutTime == null);
                if (!isInYard)
                {
                    throw new AppException("Container không có trong bãi, không thể tạo lệnh GATEOUT.", System.Net.HttpStatusCode.BadRequest);
                }
            }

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
                        Status = "Active"
                    };
                    _context.Containers.Add(container);
                }
                else
                {
                    throw new AppException("Không tìm thấy Container (chỉ tự động tạo đối với lệnh GateIn).", System.Net.HttpStatusCode.NotFound);
                }
            }


            if (jobOrder.DriverId.HasValue && !await _context.Drivers.AnyAsync(d => d.DriverId == jobOrder.DriverId))
            {
                throw new AppException("Không tìm thấy tài xế.", System.Net.HttpStatusCode.NotFound);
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

            _context.JobProgresses.Add(new JobProgress
            {
                ProgressId = Guid.NewGuid(),
                JobId = jobOrder.JobId,
                Status = JobOrderStatus.PENDING,
                CompletedAt = DateTime.UtcNow
            });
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
                    // Generate JWT token containing verificationCode
                    var token = _authService.GenerateJoborderJWT(verificationCode);
                    var authorizeUrl = $"{_portalBaseUrl}/authorize?code={token}";
                    _ = _emailService.SendAuthorizeLinkEmailAsync(contract.Customer.Email, contract.Customer.CompanyName, authorizeUrl, jobOrder.IsoCode);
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
            if (request.DriverId.HasValue && !await _context.Drivers.AnyAsync(d => d.DriverId == request.DriverId))
                throw new AppException("Không tìm thấy tài xế.", System.Net.HttpStatusCode.NotFound);

            if (request.IsoCode != null) jobOrder.IsoCode = request.IsoCode;
            if (request.DriverId != null) jobOrder.DriverId = request.DriverId;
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
            if (request.RouteDistanceM.HasValue) jobOrder.RouteDistanceM = request.RouteDistanceM;
            if (request.StorageDeadline.HasValue) jobOrder.StorageDeadline = request.StorageDeadline;

            await _context.SaveChangesAsync();
            await NotifyJobUpdate(jobOrder.JobId, jobOrder.Status ?? "PENDING", "Updated", jobOrder.DriverId);
        }
        public async Task AcceptJobAsync(Guid id)
        {
            var jobOrder = await _context.JobOrders.Include(j => j.JobProgresses).FirstOrDefaultAsync(j => j.JobId == id);
            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            if (jobOrder.Status != JobOrderStatus.PENDING)
            {
                throw new AppException("Chỉ có thể nhận lệnh khi trạng thái đang là PENDING.", System.Net.HttpStatusCode.BadRequest);
            }

            _context.JobProgresses.Add(new JobProgress
            {
                ProgressId = Guid.NewGuid(),
                JobId = id,
                Status = JobOrderStatus.IN_PROGRESS,
                CompletedAt = DateTime.UtcNow
            });
            await _context.SaveChangesAsync();
            await NotifyJobUpdate(jobOrder.JobId, JobOrderStatus.IN_PROGRESS, "Accepted", jobOrder.DriverId);
        }

        public async Task PickUpJobAsync(Guid id)
        {
            var jobOrder = await _context.JobOrders.Include(j => j.JobProgresses).FirstOrDefaultAsync(j => j.JobId == id);
            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            if (jobOrder.Status != JobOrderStatus.IN_PROGRESS)
            {
                throw new AppException("Chỉ có thể xác nhận lấy container khi trạng thái đang là IN_PROGRESS.", System.Net.HttpStatusCode.BadRequest);
            }

            _context.JobProgresses.Add(new JobProgress
            {
                ProgressId = Guid.NewGuid(),
                JobId = id,
                Status = JobOrderStatus.PICKED_UP,
                CompletedAt = DateTime.UtcNow
            });
            await _context.SaveChangesAsync();
            await NotifyJobUpdate(jobOrder.JobId, JobOrderStatus.PICKED_UP, "PickedUp", jobOrder.DriverId);
        }

        public async Task GateCheckAsync(Guid id)
        {
            var jobOrder = await _context.JobOrders.Include(j => j.JobProgresses).FirstOrDefaultAsync(j => j.JobId == id);
            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            if (jobOrder.Status != JobOrderStatus.IN_PROGRESS && jobOrder.Status != JobOrderStatus.PICKED_UP)
            {
                throw new AppException("Lệnh phải đang ở trạng thái IN_PROGRESS hoặc PICKED_UP để xác nhận cổng.", System.Net.HttpStatusCode.BadRequest);
            }

            _context.JobProgresses.Add(new JobProgress
            {
                ProgressId = Guid.NewGuid(),
                JobId = id,
                Status = JobOrderStatus.GATE_CHECKED,
                CompletedAt = DateTime.UtcNow
            });

            if (jobOrder.JobType == JobOrderType.GATEIN && string.IsNullOrEmpty(jobOrder.OccupiedPos) && jobOrder.YardId.HasValue)
            {
                var suggestedSlot = await _yardPlanningService.GetOptimalSlot(
                    jobOrder.IsoCode,
                    jobOrder.CargoWeight ?? 0,
                    jobOrder.YardId.Value,
                    jobOrder.IsReefer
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
            await NotifyJobUpdate(jobOrder.JobId, JobOrderStatus.GATE_CHECKED, "GateChecked", jobOrder.DriverId);
        }

        public async Task YardCheckAsync(Guid id)
        {
            var jobOrder = await _context.JobOrders.Include(j => j.JobProgresses).FirstOrDefaultAsync(j => j.JobId == id);
            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            if (jobOrder.Status != JobOrderStatus.IN_PROGRESS)
            {
                throw new AppException("Lệnh phải đang ở trạng thái IN_PROGRESS để xác nhận tại bãi.", System.Net.HttpStatusCode.BadRequest);
            }

            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                _context.JobProgresses.Add(new JobProgress
                {
                    ProgressId = Guid.NewGuid(),
                    JobId = id,
                    Status = JobOrderStatus.PICKED_UP,
                    CompletedAt = DateTime.UtcNow
                });

                // GATEOUT shifting logic: lên lịch REPOSITION cho các container nằm trên container vừa bị gắp
                if (jobOrder.JobType == JobOrderType.GATEOUT)
                {
                    var activeLedger = await _context.InventoryLedgers
                        .Include(l => l.LedgerDetails)
                        .FirstOrDefaultAsync(l => l.IsoCode == jobOrder.IsoCode && l.GateOutTime == null);

                    var activeDetail = activeLedger?.LedgerDetails.FirstOrDefault(d => d.EndTime == null);
                    if (activeDetail != null)
                        await _yardPlanningService.ScheduleRepositionJobsAsync(activeDetail, jobOrder.YardId);
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();
                await NotifyJobUpdate(jobOrder.JobId, JobOrderStatus.PICKED_UP, "YardChecked", jobOrder.DriverId);
            }
            catch (Exception)
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public async Task<Guid?> GateCheckOutJobAsync(Guid id)
        {
            var jobOrder = await _context.JobOrders
                .Include(j => j.JobProgresses)
                .Include(j => j.Driver)
                .FirstOrDefaultAsync(j => j.JobId == id);

            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            if (jobOrder.JobType != JobOrderType.GATEOUT)
            {
                throw new AppException("Lệnh phải là lệnh GATEOUT để xác nhận ra cổng.", System.Net.HttpStatusCode.BadRequest);
            }

            if (jobOrder.Status != JobOrderStatus.PICKED_UP)
            {
                throw new AppException("Lệnh GATEOUT phải ở trạng thái PICKED_UP để xác nhận ra cổng.", System.Net.HttpStatusCode.BadRequest);
            }

            var now = DateTime.UtcNow;
            Guid? exportedLedgerId = null;

            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                if (jobOrder.Driver?.IsInternal == true)
                {
                    jobOrder.Status = JobOrderStatus.GATE_CHECKED;

                    _context.JobProgresses.Add(new JobProgress
                    {
                        ProgressId = Guid.NewGuid(),
                        JobId = id,
                        Status = JobOrderStatus.GATE_CHECKED,
                        CompletedAt = now
                    });
                }
                else
                {
                    jobOrder.CompletedAt = now;
                    jobOrder.Status = JobOrderStatus.COMPLETED;

                    _context.JobProgresses.Add(new JobProgress
                    {
                        ProgressId = Guid.NewGuid(),
                        JobId = id,
                        Status = JobOrderStatus.COMPLETED,
                        CompletedAt = now
                    });
                }

                // Cả hai loại tài xế đều đóng sổ container rời bãi tại đây
                var ledger = await _context.InventoryLedgers
                    .Include(l => l.LedgerDetails)
                    .FirstOrDefaultAsync(l => l.IsoCode == jobOrder.IsoCode && l.GateOutTime == null);

                if (ledger != null)
                {
                    ledger.GateOutTime = now;
                    ledger.Status = InventoryLedgerStatus.EXPORTED;
                    exportedLedgerId = ledger.LedgerId;

                    var activeDetail = ledger.LedgerDetails.FirstOrDefault(d => d.EndTime == null);
                    if (activeDetail != null)
                    {
                        activeDetail.EndTime = now;
                        activeDetail.Status = "EXPORTED";
                    }
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }

            await NotifyJobUpdate(jobOrder.JobId, jobOrder.Status, "GateCheckedOut", jobOrder.DriverId);
            return exportedLedgerId;
        }

        public async Task<Guid?> CompleteJobAsync(Guid id)
        {
            var jobOrder = await _context.JobOrders
                .Include(j => j.JobProgresses)
                .Include(j => j.Driver)
                .FirstOrDefaultAsync(j => j.JobId == id);

            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            if (jobOrder.JobType == JobOrderType.GATEIN && jobOrder.Status != JobOrderStatus.GATE_CHECKED)
                throw new AppException("Lệnh GATEIN phải đi qua cổng (GATE_CHECKED) trước khi hoàn thành.", System.Net.HttpStatusCode.BadRequest);

            if (jobOrder.JobType == JobOrderType.GATEOUT)
            {
                if (jobOrder.Driver?.IsInternal == true)
                {
                    if (jobOrder.Status != JobOrderStatus.GATE_CHECKED)
                        throw new AppException("Lệnh GATEOUT của tài xế nội bộ phải đi qua cổng (GATE_CHECKED) trước khi hoàn thành.", System.Net.HttpStatusCode.BadRequest);
                }
                else
                {
                    if (jobOrder.Status != JobOrderStatus.PICKED_UP)
                        throw new AppException("Lệnh GATEOUT phải được gắp ở bãi (PICKED_UP) trước khi hoàn thành.", System.Net.HttpStatusCode.BadRequest);
                }
            }

            if (jobOrder.Status == JobOrderStatus.COMPLETED)
                throw new AppException("Lệnh đã hoàn thành rồi.", System.Net.HttpStatusCode.BadRequest);

            Guid? exportedLedgerId = null;
            var now = DateTime.UtcNow;  // Single timestamp for the whole operation

            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                jobOrder.CompletedAt = now;
                jobOrder.Status = JobOrderStatus.COMPLETED;

                _context.JobProgresses.Add(new JobProgress
                {
                    ProgressId = Guid.NewGuid(),
                    JobId = id,
                    Status = JobOrderStatus.COMPLETED,
                    CompletedAt = now
                });

                if (jobOrder.JobType == JobOrderType.GATEIN)
                {
                    if (jobOrder.BlockId == null || jobOrder.ContractId == null)
                        throw new AppException("Lệnh GateIn cần có Block và Contract để hoàn thành.", System.Net.HttpStatusCode.BadRequest);

                    var gateinContainer = await _context.Containers
                        .AsNoTracking()
                        .Select(c => new { c.IsoCode, c.SizeType })
                        .FirstOrDefaultAsync(c => c.IsoCode == jobOrder.IsoCode);
                    bool gateinIs45ft = gateinContainer?.SizeType != null
                        && ContainerIsoMapping.LengthMap.GetValueOrDefault(char.ToUpperInvariant(gateinContainer.SizeType[0]), 20) >= 45;

                    var newLedger = new InventoryLedger
                    {
                        LedgerId = Guid.NewGuid(),
                        IsoCode = jobOrder.IsoCode,
                        ContractId = jobOrder.ContractId.Value,
                        JobId = jobOrder.JobId,
                        CargoWeight = jobOrder.CargoWeight ?? 0m,
                        IsReefer = jobOrder.IsReefer,
                        TypeId = jobOrder.TypeId,
                        GateInTime = now,
                        Status = InventoryLedgerStatus.IN_YARD,
                        StorageDeadline = jobOrder.StorageDeadline
                    };
                    _context.InventoryLedgers.Add(newLedger);
                    exportedLedgerId = newLedger.LedgerId;

                    _context.InventoryLedgerDetails.Add(new InventoryLedgerDetail
                    {
                        DetailId = Guid.NewGuid(),
                        LedgerId = newLedger.LedgerId,
                        BlockId = jobOrder.BlockId.Value,
                        YardId = jobOrder.YardId,
                        OccupiedPos = jobOrder.OccupiedPos,
                        BlockedAround = gateinIs45ft,
                        JobId = jobOrder.JobId,
                        StartTime = now,
                        Status = "ACTIVE"
                    });
                }
                else if (jobOrder.JobType == JobOrderType.REPOSITION)
                {
                    var activeLedger = await _context.InventoryLedgers
                        .Include(l => l.LedgerDetails)
                        .FirstOrDefaultAsync(l => l.IsoCode == jobOrder.IsoCode && l.Status == InventoryLedgerStatus.IN_YARD);

                    if (activeLedger != null)
                    {
                        var activeDetail = activeLedger.LedgerDetails.FirstOrDefault(d => d.EndTime == null);
                        if (activeDetail != null)
                        {
                            activeDetail.EndTime = now;
                            activeDetail.Status = "MOVED";
                        }

                        var repositionContainer = await _context.Containers
                            .AsNoTracking()
                            .Select(c => new { c.IsoCode, c.SizeType })
                            .FirstOrDefaultAsync(c => c.IsoCode == jobOrder.IsoCode);
                        bool repositionIs45ft = repositionContainer?.SizeType != null
                            && ContainerIsoMapping.LengthMap.GetValueOrDefault(char.ToUpperInvariant(repositionContainer.SizeType[0]), 20) >= 45;

                        _context.InventoryLedgerDetails.Add(new InventoryLedgerDetail
                        {
                            DetailId = Guid.NewGuid(),
                            LedgerId = activeLedger.LedgerId,
                            BlockId = jobOrder.BlockId ?? 0,
                            YardId = jobOrder.YardId,
                            OccupiedPos = jobOrder.OccupiedPos,
                            BlockedAround = repositionIs45ft,
                            JobId = jobOrder.JobId,
                            StartTime = now,
                            Status = "ACTIVE"
                        });
                    }
                }
                else if (jobOrder.JobType == JobOrderType.GATEOUT)
                {
                    var ledger = await _context.InventoryLedgers
                        .Include(l => l.LedgerDetails)
                        .FirstOrDefaultAsync(l => l.IsoCode == jobOrder.IsoCode && l.GateOutTime == null);

                    if (ledger != null)
                    {
                        ledger.GateOutTime = now;
                        ledger.Status = InventoryLedgerStatus.EXPORTED;
                        exportedLedgerId = ledger.LedgerId;

                        var activeDetail = ledger.LedgerDetails.FirstOrDefault(d => d.EndTime == null);
                        if (activeDetail != null)
                        {
                            activeDetail.EndTime = now;
                            activeDetail.Status = "EXPORTED";
                        }
                    }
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

        /// <summary>
        /// Xác thực mã QR và biển số xe đầu kéo thực tế tại trạm cổng (Gate Entry) dành riêng cho tài xế bên thứ 3 (xe ngoài).
        /// Nghiệp vụ này chỉ áp dụng cho lệnh GATEOUT (Xuất bãi): 
        /// Kiểm tra tính hợp lệ của mã QR và sự trùng khớp của biển số xe, sau đó trực tiếp nâng trạng thái lệnh từ PENDING lên IN_PROGRESS 
        /// để đánh dấu xe đã được phép vào bãi tìm lấy container.
        /// </summary>
        /// <param name="code">Mã xác thực (Verification Code) được cấp cho xe ngoài.</param>
        /// <param name="licensePlate">Biển số xe thực tế ghi nhận tại cổng.</param>
        /// <returns>Thông tin Lệnh vận chuyển đã được cập nhật trạng thái.</returns>
        public async Task<JobOrder> VerifyGateEntryCodeAsync(string code, string licensePlate)
        {
            if (string.IsNullOrEmpty(code))
                throw new AppException("Vui lòng nhập mã xác nhận.");

            if (string.IsNullOrWhiteSpace(licensePlate))
                throw new AppException("Biển số xe đầu kéo không được để trống.");

            var job = await _context.JobOrders
                .Include(j => j.IsoCodeNavigation)
                .Include(j => j.Driver)
                    .ThenInclude(d => d!.User)
                .Include(j => j.Driver)
                    .ThenInclude(d => d!.Vehicle)
                .Include(j => j.Block)
                .Include(j => j.Contract)
                    .ThenInclude(c => c!.Customer)
                .Include(j => j.JobProgresses)
                .FirstOrDefaultAsync(j => j.VerificationCode != null && j.VerificationCode == code
                    && ((j.JobProgresses.OrderByDescending(p => p.CompletedAt).Select(p => p.Status).FirstOrDefault() ?? "PENDING") == JobOrderStatus.PENDING
                     || (j.JobProgresses.OrderByDescending(p => p.CompletedAt).Select(p => p.Status).FirstOrDefault() ?? "PENDING") == JobOrderStatus.IN_PROGRESS));

            if (job == null)
                throw new AppException("Mã xác nhận không hợp lệ hoặc lệnh đã được thực hiện.", System.Net.HttpStatusCode.NotFound);

            if (job.JobType != JobOrderType.GATEOUT)
            {
                throw new AppException("Mã xác thực không hợp lệ.", System.Net.HttpStatusCode.BadRequest);
            }

            if (job.Driver?.Vehicle != null)
            {
                var normalizedPlate = licensePlate.Replace("-", "").Replace(".", "").Replace(" ", "").Trim().ToUpper();
                var vehiclePlate = job.Driver.Vehicle.LicensePlate.Replace("-", "").Replace(".", "").Replace(" ", "").ToUpper();
                if (normalizedPlate != vehiclePlate)
                    throw new AppException("Biển số xe không khớp với xe đăng ký.", System.Net.HttpStatusCode.BadRequest);
            }

            if (job.Status != JobOrderStatus.PENDING)
                throw new AppException("Mã xác thực không hợp lệ.");

            _context.JobProgresses.Add(new JobProgress
            {
                ProgressId = Guid.NewGuid(),
                JobId = job.JobId,
                Status = JobOrderStatus.IN_PROGRESS,
                CompletedAt = DateTime.UtcNow
            });
            job.Status = JobOrderStatus.IN_PROGRESS;

            await _context.SaveChangesAsync();
            await NotifyJobUpdate(job.JobId, job.Status, "GateCheckedIn", job.DriverId);

            return job;
        }

        public async Task<JobOrder> GateCheckInAsync(Guid jobId, string? sealNo, string? licensePlate)
        {
            if (string.IsNullOrWhiteSpace(licensePlate))
                throw new AppException("Biển số xe đầu kéo không được để trống.");

            var job = await _context.JobOrders
                .Include(j => j.Driver)
                    .ThenInclude(d => d!.Vehicle)
                .Include(j => j.JobProgresses)
                .FirstOrDefaultAsync(j => j.JobId == jobId);

            if (job == null)
                throw new AppException("Không tìm thấy lệnh.", System.Net.HttpStatusCode.NotFound);

            if (job.JobType != JobOrderType.GATEIN && job.JobType != JobOrderType.GATEOUT)
                throw new AppException("Lệnh này không phải là lệnh nhập/xuất bãi.");



            if (job.JobType == JobOrderType.GATEOUT)
            {
                if (job.Status != JobOrderStatus.PENDING)
                    throw new AppException("Lệnh xuất bãi phải đang ở trạng thái PENDING để vào cổng.");

                _context.JobProgresses.Add(new JobProgress
                {
                    ProgressId = Guid.NewGuid(),
                    JobId = jobId,
                    Status = JobOrderStatus.IN_PROGRESS,
                    CompletedAt = DateTime.UtcNow
                });
            }
            else
            {
                _context.JobProgresses.Add(new JobProgress
                {
                    ProgressId = Guid.NewGuid(),
                    JobId = jobId,
                    Status = JobOrderStatus.GATE_CHECKED,
                    CompletedAt = DateTime.UtcNow
                });
            }

            job.SealNo = sealNo;

            // Biển số kiểm tra qua driver.Vehicle (vehicle đã gắn với driver)
            if (!string.IsNullOrEmpty(licensePlate) && job.Driver?.Vehicle != null)
            {
                var normalizedPlate = licensePlate.Replace("-", "").Replace(".", "").Replace(" ", "").Trim().ToUpper();
                var vehiclePlate = job.Driver.Vehicle.LicensePlate.Replace("-", "").Replace(".", "").Replace(" ", "").ToUpper();
                if (normalizedPlate != vehiclePlate)
                    throw new AppException($"Biển số xe không khớp. Xe được giao: {job.Driver.Vehicle.LicensePlate}.", System.Net.HttpStatusCode.BadRequest);
            }

            if (job.JobType == JobOrderType.GATEIN && string.IsNullOrEmpty(job.OccupiedPos) && job.YardId.HasValue)
            {
                var suggestedSlot = await _yardPlanningService.GetOptimalSlot(
                    job.IsoCode,
                    job.CargoWeight ?? 0,
                    job.YardId.Value,
                    job.IsReefer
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
            var jobOrder = await _context.JobOrders.Include(j => j.JobProgresses).FirstOrDefaultAsync(j => j.JobId == id);
            if (jobOrder == null)
            {
                throw new AppException("Không tìm thấy lệnh công việc.", System.Net.HttpStatusCode.NotFound);
            }

            _context.JobProgresses.Add(new JobProgress
            {
                ProgressId = Guid.NewGuid(),
                JobId = id,
                Status = JobOrderStatus.CANCELLED,
                CompletedAt = DateTime.UtcNow
            });
            await _context.SaveChangesAsync();
            await NotifyJobUpdate(id, JobOrderStatus.CANCELLED, "Deleted", jobOrder.DriverId);
        }

        /// <summary>
        /// Lấy thông tin lệnh bằng verification code để hiển thị trên trang ủy quyền.
        /// </summary>
        public async Task<JobOrder> GetJobByVerificationCodeAsync(string code)
        {
            if (string.IsNullOrWhiteSpace(code))
                throw new AppException("Mã xác nhận không hợp lệ.", System.Net.HttpStatusCode.BadRequest);

            // code is the signed JWT token containing the verification code. Decode it securely:
            var verificationCode = _authService.ValidateAndGetJoborderJWT(code);

            var job = await _context.JobOrders
                .Include(j => j.IsoCodeNavigation)
                .Include(j => j.Yard)
                .Include(j => j.Contract)
                    .ThenInclude(c => c!.Customer)
                .Include(j => j.JobProgresses)
                .Include(j => j.Driver)
                    .ThenInclude(d => d!.Vehicle)
                .FirstOrDefaultAsync(j => j.VerificationCode == verificationCode);

            if (job == null)
                throw new AppException("Mã xác nhận không tồn tại hoặc lệnh đã được xử lý.", System.Net.HttpStatusCode.NotFound);

            var latestStatus = job.JobProgresses
                .OrderByDescending(p => p.CompletedAt)
                .Select(p => p.Status)
                .FirstOrDefault() ?? "PENDING";

            if (latestStatus != "PENDING")
                throw new AppException("Lệnh vận chuyển đã bắt đầu thực hiện hoặc hoàn thành. Không thể chỉnh sửa thông tin ủy quyền.", System.Net.HttpStatusCode.Gone);

            return job;
        }

        /// <summary>
        /// Tài xế T3 khai báo thông tin — tạo/cập nhật Driver + Vehicle và gắn vào job order.
        /// </summary>
        public async Task<JobOrder> AuthorizeDriverAsync(
            string code,
            string fullName,
            string phone,
            string idNumber,
            string licensePlate,
            string vehicleType)
        {
            if (string.IsNullOrWhiteSpace(code))
                throw new AppException("Mã xác nhận không được để trống.");

            var verificationCode = _authService.ValidateAndGetJoborderJWT(code);

            if (string.IsNullOrWhiteSpace(fullName))
                throw new AppException("Họ và tên tài xế không được để trống.");
            if (string.IsNullOrWhiteSpace(phone))
                throw new AppException("Số điện thoại không được để trống.");
            if (string.IsNullOrWhiteSpace(idNumber))
                throw new AppException("Số CCCD/GPLX không được để trống.");
            if (string.IsNullOrWhiteSpace(licensePlate))
                throw new AppException("Biển số xe không được để trống.");

            var job = await _context.JobOrders
                .Include(j => j.JobProgresses)
                .FirstOrDefaultAsync(j => j.VerificationCode == verificationCode);

            if (job == null)
                throw new AppException("Mã xác nhận không tồn tại hoặc lệnh đã được xử lý.", System.Net.HttpStatusCode.NotFound);

            var latestStatus = job.JobProgresses
                .OrderByDescending(p => p.CompletedAt)
                .Select(p => p.Status)
                .FirstOrDefault() ?? "PENDING";

            if (latestStatus != "PENDING")
                throw new AppException("Lệnh vận chuyển đã bắt đầu thực hiện hoặc hoàn thành. Không thể chỉnh sửa thông tin ủy quyền.", System.Net.HttpStatusCode.Gone);

            if (job.DriverId.HasValue)
            {
                // Cập nhật tài xế và phương tiện đã khai báo trước đó
                var existingDriver = await _context.Drivers
                    .Include(d => d.Vehicle)
                    .FirstOrDefaultAsync(d => d.DriverId == job.DriverId.Value);

                if (existingDriver != null)
                {
                    existingDriver.FullName = fullName.Trim();
                    existingDriver.Phone = phone.Trim();
                    existingDriver.IdNumber = idNumber.Trim();

                    if (existingDriver.Vehicle != null)
                    {
                        existingDriver.Vehicle.LicensePlate = licensePlate.Trim().ToUpper();
                        existingDriver.Vehicle.VehicleType = vehicleType.Trim();
                    }
                    else
                    {
                        var vehicle = new Vehicle
                        {
                            LicensePlate = licensePlate.Trim().ToUpper(),
                            VehicleType = vehicleType.Trim(),
                            Status = "Active"
                        };
                        _context.Vehicles.Add(vehicle);
                        await _context.SaveChangesAsync();
                        existingDriver.VehicleId = vehicle.VehicleId;
                    }
                }
            }
            else
            {
                // Tạo Vehicle mới
                var vehicle = new Vehicle
                {
                    LicensePlate = licensePlate.Trim().ToUpper(),
                    VehicleType = vehicleType.Trim(),
                    Status = "Active"
                };
                _context.Vehicles.Add(vehicle);
                await _context.SaveChangesAsync(); // cần VehicleId trước

                // Tạo Driver T3 mới
                var driver = new Driver
                {
                    DriverId = Guid.NewGuid(),
                    IsInternal = false,
                    FullName = fullName.Trim(),
                    Phone = phone.Trim(),
                    IdNumber = idNumber.Trim(),
                    VehicleId = vehicle.VehicleId,
                    CreatedAt = DateTime.UtcNow
                };
                _context.Drivers.Add(driver);

                // Gắn vào job order
                job.DriverId = driver.DriverId;
            }

            await _context.SaveChangesAsync();

            await NotifyJobUpdate(job.JobId, job.Status, "DriverAuthorized", null);

            return job;
        }

        public async Task UpdateEPodUrlAsync(Guid id, string ePodUrl)
        {
            var jobOrder = await _context.JobOrders.FirstOrDefaultAsync(j => j.JobId == id);
            if (jobOrder != null)
            {
                jobOrder.EPodUrl = ePodUrl;
                await _context.SaveChangesAsync();
            }
        }
    }
}
