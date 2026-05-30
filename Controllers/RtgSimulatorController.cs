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
        /// RTG xác nhận gắp container lên xe (GATEOUT: IN_PROGRESS → YARD_CHECKED)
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

            _context.JobProgresses.Add(new JobProgress
            {
                ProgressId = Guid.NewGuid(),
                JobId = id,
                Status = JobOrderStatus.YARD_CHECKED,
                CompletedAt = DateTime.UtcNow
            });

            // Ghi chú: Ledger chỉ được đóng sổ (EXPORTED) khi container thực sự
            // ra khỏi cổng bãi — tức là khi bảo vệ xác nhận qua POST /gate/check-out.
            // KHÔNG đóng sổ ở đây để tránh conflict với luồng check-out.

            await _context.SaveChangesAsync();
            await NotifyJobUpdate(job.JobId, JobOrderStatus.YARD_CHECKED, "YardChecked", job.DriverId);
            return Ok(new { message = "RTG đã gắp container lên xe.", status = JobOrderStatus.YARD_CHECKED });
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

                    _context.InventoryLedgers.Add(new InventoryLedger
                    {
                        LedgerId = Guid.NewGuid(),
                        IsoCode = job.IsoCode,
                        BlockId = job.BlockId.Value,
                        YardId = job.YardId,
                        ContractId = job.ContractId.Value,
                        JobId = job.JobId,
                        OccupiedPos = job.OccupiedPos,
                        CargoWeight = job.CargoWeight ?? 0m,
                        IsReefer = job.IsReefer,
                        TypeId = job.TypeId,
                        GateInTime = DateTime.UtcNow,
                        Status = InventoryLedgerStatus.IN_YARD
                    });
                }
                else if (job.JobType == JobOrderType.REPOSITION)
                {
                    var oldLedger = await _context.InventoryLedgers
                        .FirstOrDefaultAsync(l => l.IsoCode == job.IsoCode && l.Status == InventoryLedgerStatus.IN_YARD);
                    if (oldLedger != null)
                    {
                        oldLedger.Status = InventoryLedgerStatus.MOVED;
                        oldLedger.GateOutTime = DateTime.UtcNow;
                    }
                    _context.InventoryLedgers.Add(new InventoryLedger
                    {
                        LedgerId = Guid.NewGuid(),
                        IsoCode = job.IsoCode,
                        BlockId = job.BlockId ?? 0,
                        YardId = job.YardId,
                        ContractId = oldLedger?.ContractId ?? job.ContractId ?? Guid.Empty,
                        JobId = job.JobId,
                        OccupiedPos = job.OccupiedPos,
                        CargoWeight = oldLedger?.CargoWeight ?? job.CargoWeight ?? 0m,
                        IsReefer = oldLedger?.IsReefer ?? job.IsReefer,
                        TypeId = oldLedger?.TypeId ?? job.TypeId,
                        GateInTime = DateTime.UtcNow,
                        Status = InventoryLedgerStatus.IN_YARD
                    });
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
        /// Giả lập Gatekeeper xác nhận container ra khỏi cảng (GATEOUT: YARD_CHECKED → COMPLETED)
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

            if (job.Status != JobOrderStatus.YARD_CHECKED)
                throw new AppException("Container phải được gắp lên xe trước (YARD_CHECKED).", System.Net.HttpStatusCode.BadRequest);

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
