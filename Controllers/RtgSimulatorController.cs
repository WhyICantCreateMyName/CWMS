using CWMS_API.Models;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using CWMS_API.Hubs;

namespace CWMS_API.Controllers
{
    /// <summary>
    /// Giả lập RTG (Cần trục bãi) — Không cần xác thực.
    /// Dùng để mô phỏng thao tác xác nhận container tại bãi trong quá trình demo.
    /// </summary>
    [Route("rtg")]
    [ApiController]
    [AllowAnonymous]
    public class RtgSimulatorController : ControllerBase
    {
        private readonly DBContext _context;
        private readonly IHubContext<DriverHub> _hubContext;

        public RtgSimulatorController(DBContext context, IHubContext<DriverHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        private async Task NotifyJobUpdate(Guid jobId, string status, string updateType, Guid? driverId = null)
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

        /// <summary>
        /// Lấy danh sách lệnh đang chờ xác nhận tại bãi.
        /// GATEIN + GATE_CHECKED = chờ RTG xếp container vào slot → Complete
        /// GATEOUT + IN_PROGRESS = chờ RTG gắp container lên xe → YardCheck
        /// </summary>
        [HttpGet("pending")]
        public async Task<IActionResult> GetPendingYardJobs()
        {
            var jobs = await _context.JobOrders
                .Include(j => j.IsoCodeNavigation)
                .Include(j => j.Driver)
                .Include(j => j.Block)
                .Include(j => j.JobProgresses)
                .Where(j =>
                    (j.JobType == JobOrderType.GATEIN && (j.JobProgresses.OrderByDescending(p => p.CompletedAt).Select(p => p.Status).FirstOrDefault() ?? "PENDING") == JobOrderStatus.GATE_CHECKED) ||
                    (j.JobType == JobOrderType.GATEOUT && (j.JobProgresses.OrderByDescending(p => p.CompletedAt).Select(p => p.Status).FirstOrDefault() ?? "PENDING") == JobOrderStatus.IN_PROGRESS) ||
                    (j.JobType == JobOrderType.REPOSITION && (j.JobProgresses.OrderByDescending(p => p.CompletedAt).Select(p => p.Status).FirstOrDefault() ?? "PENDING") == JobOrderStatus.IN_PROGRESS))
                .OrderByDescending(j => j.CreateAt)
                .Select(j => new
                {
                    j.JobId,
                    j.IsoCode,
                    j.JobType,
                    Status = j.JobProgresses.OrderByDescending(p => p.CompletedAt).Select(p => p.Status).FirstOrDefault() ?? "PENDING",
                    j.OccupiedPos,
                    j.IsReefer,
                    DriverName = j.Driver != null ? j.Driver.FullName : null,
                    BlockName = j.Block != null ? j.Block.BlockName : null,
                    SizeType = j.IsoCodeNavigation != null ? j.IsoCodeNavigation.SizeType : null,
                    j.CreateAt
                })
                .ToListAsync();

            return Ok(jobs);
        }

        /// <summary>
        /// RTG xác nhận gắp container lên xe (GATEOUT: IN_PROGRESS → PICKED_UP)
        /// </summary>
        [HttpPost("{id}/yard-confirm")]
        public async Task<IActionResult> YardConfirm(Guid id)
        {
            var job = await _context.JobOrders
                .Include(j => j.JobProgresses)
                .FirstOrDefaultAsync(j => j.JobId == id);
            if (job == null) throw new AppException("Không tìm thấy lệnh.", System.Net.HttpStatusCode.NotFound);

            if (job.Status != JobOrderStatus.IN_PROGRESS)
                throw new AppException($"Lệnh phải ở trạng thái IN_PROGRESS. Hiện tại: {job.Status}", System.Net.HttpStatusCode.BadRequest);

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

                // GATEOUT shifting logic: If container at tier T is picked up, containers stacked directly on top (tier > T) drop by 1 tier
                if (job.JobType == JobOrderType.GATEOUT)
                {
                    var activeLedger = await _context.InventoryLedgers
                        .Include(l => l.LedgerDetails)
                        .FirstOrDefaultAsync(l => l.IsoCode == job.IsoCode && l.GateOutTime == null);

                    var activeDetail = activeLedger?.LedgerDetails.FirstOrDefault(d => d.EndTime == null);
                    if (activeDetail != null && !string.IsNullOrEmpty(activeDetail.OccupiedPos))
                    {
                        var pos = System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, int>>(activeDetail.OccupiedPos, new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                        if (pos != null)
                        {
                            int bay = pos.ContainsKey("Bay") ? pos["Bay"] : (pos.ContainsKey("bay") ? pos["bay"] : 0);
                            int row = pos.ContainsKey("Row") ? pos["Row"] : (pos.ContainsKey("row") ? pos["row"] : 0);
                            int tier = pos.ContainsKey("Tier") ? pos["Tier"] : (pos.ContainsKey("tier") ? pos["tier"] : 0);

                            if (bay > 0 && row > 0 && tier > 0)
                            {
                                var upperDetails = await _context.InventoryLedgerDetails
                                    .Include(d => d.Ledger)
                                    .Where(d => d.EndTime == null && d.BlockId == activeDetail.BlockId && d.Status == "ACTIVE")
                                    .ToListAsync();

                                var detailsToShift = new List<InventoryLedgerDetail>();
                                foreach (var d in upperDetails)
                                {
                                    if (string.IsNullOrEmpty(d.OccupiedPos)) continue;
                                    var uPos = System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, int>>(d.OccupiedPos, new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                                    if (uPos != null)
                                    {
                                        int uBay = uPos.ContainsKey("Bay") ? uPos["Bay"] : (uPos.ContainsKey("bay") ? uPos["bay"] : 0);
                                        int uRow = uPos.ContainsKey("Row") ? uPos["Row"] : (uPos.ContainsKey("row") ? uPos["row"] : 0);
                                        int uTier = uPos.ContainsKey("Tier") ? uPos["Tier"] : (uPos.ContainsKey("tier") ? uPos["tier"] : 0);

                                        if (uBay == bay && uRow == row && uTier > tier)
                                        {
                                            detailsToShift.Add(d);
                                        }
                                    }
                                }

                                foreach (var d in detailsToShift)
                                {
                                    var uPos = System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, int>>(d.OccupiedPos!, new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                                    int uTier = uPos.ContainsKey("Tier") ? uPos["Tier"] : (uPos.ContainsKey("tier") ? uPos["tier"] : 0);

                                    uPos["Tier"] = uTier - 1;
                                    if (uPos.ContainsKey("tier")) uPos["tier"] = uTier - 1;
                                    var newOccupiedPos = System.Text.Json.JsonSerializer.Serialize(uPos);

                                    d.EndTime = DateTime.UtcNow;
                                    d.Status = "MOVED";

                                    var newDetail = new InventoryLedgerDetail
                                    {
                                        DetailId = Guid.NewGuid(),
                                        LedgerId = d.LedgerId,
                                        BlockId = d.BlockId,
                                        YardId = d.YardId,
                                        OccupiedPos = newOccupiedPos,
                                        BlockedAround = d.BlockedAround,
                                        StartTime = DateTime.UtcNow,
                                        Status = "ACTIVE",
                                        JobId = job.JobId
                                    };
                                    _context.InventoryLedgerDetails.Add(newDetail);
                                }
                            }
                        }
                    }
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                await NotifyJobUpdate(job.JobId, JobOrderStatus.PICKED_UP, "YardChecked", job.DriverId);
                return Ok(new { message = "RTG đã gắp container lên xe.", status = JobOrderStatus.PICKED_UP });
            }
            catch (Exception)
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        /// <summary>
        /// RTG xác nhận đã xếp container vào slot (GATEIN: GATE_CHECKED → COMPLETED)
        /// Hoặc hoàn thành REPOSITION
        /// </summary>
        [HttpPost("{id}/place-confirm")]
        public async Task<IActionResult> PlaceConfirm(Guid id)
        {
            var job = await _context.JobOrders
                .Include(j => j.JobProgresses)
                .FirstOrDefaultAsync(j => j.JobId == id);
            if (job == null) throw new AppException("Không tìm thấy lệnh.", System.Net.HttpStatusCode.NotFound);

            if (job.JobType == JobOrderType.GATEIN && job.Status != JobOrderStatus.GATE_CHECKED)
                throw new AppException("Lệnh GATEIN phải đi qua cổng trước.", System.Net.HttpStatusCode.BadRequest);
            if (job.JobType == JobOrderType.REPOSITION && job.Status != JobOrderStatus.IN_PROGRESS)
                throw new AppException("Lệnh REPOSITION phải đang IN_PROGRESS.", System.Net.HttpStatusCode.BadRequest);

            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                job.CompletedAt = DateTime.UtcNow;

                _context.JobProgresses.Add(new JobProgress
                {
                    ProgressId = Guid.NewGuid(),
                    JobId = id,
                    Status = JobOrderStatus.COMPLETED,
                    CompletedAt = job.CompletedAt.Value
                });

                if (job.JobType == JobOrderType.GATEIN)
                {
                    // Giả lập: Nếu thiếu Block hoặc Contract, tự động gán cái đầu tiên tìm thấy để bypass lỗi
                    if (job.BlockId == null)
                    {
                        var defaultBlock = await _context.Blocks.FirstOrDefaultAsync(b => b.YardId == job.YardId);
                        if (defaultBlock != null) job.BlockId = defaultBlock.BlockId;
                        else throw new AppException("Không tìm thấy Block nào trong bãi để gán tự động.", System.Net.HttpStatusCode.BadRequest);
                    }

                    if (job.ContractId == null)
                    {
                        var defaultContract = await _context.Contracts.FirstOrDefaultAsync();
                        if (defaultContract != null) job.ContractId = defaultContract.ContractId;
                        else throw new AppException("Không tìm thấy Contract nào trong hệ thống để gán tự động.", System.Net.HttpStatusCode.BadRequest);
                    }

                    var newLedger = new InventoryLedger
                    {
                        LedgerId = Guid.NewGuid(),
                        IsoCode = job.IsoCode,
                        ContractId = job.ContractId.Value,
                        JobId = job.JobId,
                        CargoWeight = job.CargoWeight ?? 0m,
                        IsReefer = job.IsReefer,
                        TypeId = job.TypeId,
                        GateInTime = DateTime.UtcNow,
                        Status = InventoryLedgerStatus.IN_YARD
                    };
                    _context.InventoryLedgers.Add(newLedger);

                    _context.InventoryLedgerDetails.Add(new InventoryLedgerDetail
                    {
                        DetailId = Guid.NewGuid(),
                        LedgerId = newLedger.LedgerId,
                        BlockId = job.BlockId.Value,
                        YardId = job.YardId,
                        OccupiedPos = job.OccupiedPos,
                        BlockedAround = false,
                        JobId = job.JobId,
                        StartTime = DateTime.UtcNow,
                        Status = "ACTIVE"
                    });
                }
                else if (job.JobType == JobOrderType.REPOSITION)
                {
                    var activeLedger = await _context.InventoryLedgers
                        .Include(l => l.LedgerDetails)
                        .FirstOrDefaultAsync(l => l.IsoCode == job.IsoCode && l.Status == InventoryLedgerStatus.IN_YARD);

                    if (activeLedger != null)
                    {
                        var activeDetail = activeLedger.LedgerDetails.FirstOrDefault(d => d.EndTime == null);
                        if (activeDetail != null)
                        {
                            activeDetail.EndTime = DateTime.UtcNow;
                            activeDetail.Status = "MOVED";
                        }

                        _context.InventoryLedgerDetails.Add(new InventoryLedgerDetail
                        {
                            DetailId = Guid.NewGuid(),
                            LedgerId = activeLedger.LedgerId,
                            BlockId = job.BlockId ?? 0,
                            YardId = job.YardId,
                            OccupiedPos = job.OccupiedPos,
                            BlockedAround = false,
                            JobId = job.JobId,
                            StartTime = DateTime.UtcNow,
                            Status = "ACTIVE"
                        });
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

            await NotifyJobUpdate(job.JobId, JobOrderStatus.COMPLETED, "Completed", job.DriverId);
            return Ok(new { message = "RTG đã xếp container vào vị trí. Lệnh hoàn thành.", status = JobOrderStatus.COMPLETED });
        }
        /// <summary>
        /// Giả lập Gatekeeper xác nhận container ra khỏi cảng (GATEOUT: PICKED_UP → COMPLETED)
        /// </summary>
        [HttpPost("{id}/gateout-confirm")]
        public async Task<IActionResult> GateOutConfirm(Guid id)
        {
            var job = await _context.JobOrders
                .Include(j => j.JobProgresses)
                .FirstOrDefaultAsync(j => j.JobId == id);
            if (job == null) throw new AppException("Không tìm thấy lệnh.", System.Net.HttpStatusCode.NotFound);

            if (job.JobType != JobOrderType.GATEOUT)
                throw new AppException("Đây không phải là lệnh GATEOUT.", System.Net.HttpStatusCode.BadRequest);

            if (job.Status != JobOrderStatus.PICKED_UP)
                throw new AppException("Container phải được gắp lên xe trước (PICKED_UP).", System.Net.HttpStatusCode.BadRequest);

            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                job.CompletedAt = DateTime.UtcNow;

                _context.JobProgresses.Add(new JobProgress
                {
                    ProgressId = Guid.NewGuid(),
                    JobId = id,
                    Status = JobOrderStatus.COMPLETED,
                    CompletedAt = job.CompletedAt.Value
                });

                // Ledger và Container đã được cập nhật ở bước YardConfirm rồi
                await _context.SaveChangesAsync();
                await transaction.CommitAsync();
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }

            await NotifyJobUpdate(job.JobId, JobOrderStatus.COMPLETED, "Completed", job.DriverId);
            return Ok(new { message = "Xác nhận ra cổng thành công. Lệnh xuất bãi hoàn thành.", status = JobOrderStatus.COMPLETED });
        }
    }
}
