using CWMS_API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CWMS_API.Utils;
using CWMS_API.Services;

namespace CWMS_API.Controllers
{
    public class CreateInventoryLedgerRequest
    {
        public int BlockId { get; set; }
        public int? YardId { get; set; }
        public bool IsReefer { get; set; } = false;
        public short? TypeId { get; set; }
        public Guid? JobId { get; set; }
        public DateTime GateInTime { get; set; }
        public string Status { get; set; } = null!;
        public string? OccupiedPos { get; set; }
        public Guid ContractId { get; set; }
        public decimal CargoWeight { get; set; }
        public string IsoCode { get; set; } = null!;
    }

    public class UpdateInventoryLedgerRequest
    {
        public int? BlockId { get; set; }
        public int? YardId { get; set; }
        public bool? IsReefer { get; set; }
        public short? TypeId { get; set; }
        public DateTime? GateOutTime { get; set; }
        public string? Status { get; set; }
        public string? OccupiedPos { get; set; }
        public decimal? CargoWeight { get; set; }
    }

    [Route("inventory-ledger")]
    [ApiController]
    [Authorize(Roles = "Admin,Dispatcher")]
    public class InventoryLedgersController : ControllerBase
    {
        private readonly Services.InventoryLedgers _ledgerService;

        public InventoryLedgersController(Services.InventoryLedgers ledgerService)
        {
            _ledgerService = ledgerService;
        }

        [HttpGet]
        public async Task<IActionResult> GetLedgers(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? isoCode = null,
            [FromQuery] int? blockId = null,
            [FromQuery] string? status = null)
        {
            var (total, items) = await _ledgerService.GetLedgersAsync(page, limit, isoCode, blockId, status);

            var formattedItems = items.Select(l => new
            {
                l.LedgerId,
                l.IsoCode,
                l.BlockId,
                l.YardId,
                l.OccupiedPos,
                l.GateInTime,
                l.GateOutTime,
                l.Status,
                l.CargoWeight,
                l.IsReefer,
                l.TypeId,
                l.ContractId,
                CargoType = l.Type == null ? null : new
                {
                    l.Type.Type,
                    l.Type.MinTemperature,
                    l.Type.MaxTemperature,
                    l.Type.MinHumidity,
                    l.Type.MaxHumidity
                },
                BlockName = l.Block?.BlockName,
                ContainerType = l.IsoCodeNavigation?.SizeType
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetLedgerById(Guid id)
        {
            var ledger = await _ledgerService.GetLedgerByIdAsync(id);

            return Ok(new
            {
                ledger.LedgerId,
                ledger.IsoCode,
                ledger.BlockId,
                ledger.YardId,
                ledger.OccupiedPos,
                ledger.GateInTime,
                ledger.GateOutTime,
                ledger.Status,
                ledger.CargoWeight,
                ledger.IsReefer,
                ledger.TypeId,
                ledger.ContractId,
                CargoType = ledger.Type == null ? null : new
                {
                    ledger.Type.Type,
                    ledger.Type.MinTemperature,
                    ledger.Type.MaxTemperature,
                    ledger.Type.MinHumidity,
                    ledger.Type.MaxHumidity
                },
                BlockName = ledger.Block?.BlockName,
                ContainerType = ledger.IsoCodeNavigation?.SizeType
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateLedger([FromBody] CreateInventoryLedgerRequest request)
        {
            try
            {
                var ledger = new InventoryLedger
                {
                    BlockId = request.BlockId,
                    YardId = request.YardId,
                    IsReefer = request.IsReefer,
                    TypeId = request.TypeId,
                    JobId = request.JobId,
                    GateInTime = request.GateInTime,
                    Status = request.Status,
                    OccupiedPos = request.OccupiedPos,
                    ContractId = request.ContractId,
                    CargoWeight = request.CargoWeight,
                    IsoCode = request.IsoCode
                };

                var created = await _ledgerService.CreateLedgerAsync(ledger);
                return Ok(new { message = "Thêm mới sổ lưu kho thành công", ledgerId = created.LedgerId });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi thêm mới sổ lưu kho: " + ex.Message);
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateLedger(Guid id, [FromBody] UpdateInventoryLedgerRequest request)
        {
            try
            {
                var ledger = new InventoryLedger
                {
                    BlockId = request.BlockId ?? 0,
                    YardId = request.YardId,
                    IsReefer = request.IsReefer ?? false,
                    TypeId = request.TypeId,
                    GateOutTime = request.GateOutTime,
                    Status = request.Status,
                    OccupiedPos = request.OccupiedPos,
                    CargoWeight = request.CargoWeight ?? 0m
                };

                await _ledgerService.UpdateLedgerAsync(id, ledger);
                return Ok(new { message = "Cập nhật thông tin sổ lưu kho thành công" });
            }
            catch (AppException)
            {
                throw;
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi cập nhật sổ lưu kho: " + ex.Message);
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteLedger(Guid id)
        {
            try
            {
                await _ledgerService.DeleteLedgerAsync(id);
                return Ok(new { message = "Xóa thông tin sổ lưu kho thành công" });
            }
            catch (AppException)
            {
                throw;
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi xóa sổ lưu kho: " + ex.Message);
            }
        }

        [HttpGet("history/{isoCode}")]
        public async Task<IActionResult> GetHistory(string isoCode, [FromQuery] int page = 1, [FromQuery] int limit = 10)
        {
            try
            {
                var (data, total) = await _ledgerService.GetHistoryAsync(isoCode, page, limit);
                return Ok(new
                {
                    total,
                    page,
                    limit,
                    data
                });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi lấy lịch sử container: " + ex.Message);
            }
        }
    }
}
