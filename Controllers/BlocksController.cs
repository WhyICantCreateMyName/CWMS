using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
using Dapper;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System.Text.Json;

namespace CWMS_API.Controllers
{
    public class BlockExceptionRequest
    {
        public int FromBay { get; set; }
        public int ToBay { get; set; }
        public int FromRow { get; set; }
        public int ToRow { get; set; }
        public int FromTier { get; set; }
        public int ToTier { get; set; }
        public decimal? WeightLimitOverride { get; set; }
        public string Type { get; set; } = string.Empty;
    }

    public class CreateBlockRequest
    {
        public string BlockName { get; set; } = string.Empty;
        public decimal DefaultStackWeightLimit { get; set; }
        public int YardId { get; set; }
        public int MaxBays { get; set; }
        public int MaxRows { get; set; }
        public int MaxTiers { get; set; }
        public int[]? Position { get; set; }
        public decimal PreferredSizeTeu { get; set; }
        public BlockExceptionRequest[]? BlockExceptions { get; set; }
    }


    public class UpdateBlockRequest
    {
        public string? BlockName { get; set; }
        public decimal? DefaultStackWeightLimit { get; set; }
        public int YardId { get; set; }
        public int MaxBays { get; set; }
        public int MaxRows { get; set; }
        public int MaxTiers { get; set; }
        public string? Status { get; set; }
        public int[]? Position { get; set; }
        public decimal PreferredSizeTeu { get; set; }
        public BlockExceptionRequest[]? BlockExceptions { get; set; }
    }


    [Route("block")]
    [ApiController]
    [Authorize(Roles = "Admin,Dispatcher")]
    public class BlocksController : ControllerBase
    {
        private readonly DBContext _context;
        private readonly int _maxLimit;
        private readonly YardPlanningService _planningService;

        // private readonly YardPlanningService _planningService;

        public BlocksController(DBContext context, IConfiguration config, YardPlanningService planningService)
        {
            _context = context;
            _planningService = planningService;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }


        [HttpGet]
        public async Task<IActionResult> GetBlocks(
            [FromQuery] int yardId)
        {
            var blocks = await _context.Blocks
                .Where(b => b.YardId == yardId)
                .ToListAsync();

            var blockIds = blocks.Select(b => b.BlockId).ToList();
            var allExceptions = await _context.BlockExceptions
                .Where(e => blockIds.Contains(e.BlockId))
                .ToListAsync();

            var formattedItems = blocks.Select(b => new
            {
                b.BlockId,
                b.BlockName,
                b.DefaultStackWeightLimit,
                b.YardId,
                b.Status,
                b.MaxRows,
                b.MaxBays,
                b.MaxTiers,
                b.Position,
                b.PreferredSizeTeu,
                BlockExceptions = allExceptions
                    .Where(e => e.BlockId == b.BlockId)
                    .Select(e => new { e.FromBay, e.ToBay, e.FromRow, e.ToRow, e.FromTier, e.ToTier, e.WeightLimitOverride, e.Type })
            });

            return Ok(formattedItems);
        }

        [HttpGet("{id}")]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> GetBlockById(int id)
        {
            var block = await _context.Blocks.FindAsync(id);

            if (block == null)
                return NotFound(new { message = "Block not found" });

            var exceptions = await _context.BlockExceptions
                .Where(e => e.BlockId == id)
                .ToListAsync();

            return Ok(new
            {
                block.BlockId,
                block.BlockName,
                block.DefaultStackWeightLimit,
                block.YardId,
                block.Status,
                block.MaxRows,
                block.MaxBays,
                block.MaxTiers,
                block.Position,
                block.PreferredSizeTeu,
                BlockExceptions = exceptions.Select(e => new { e.FromBay, e.ToBay, e.FromRow, e.ToRow, e.FromTier, e.ToTier, e.WeightLimitOverride, e.Type })
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateBlock([FromBody] CreateBlockRequest request)
        {
            try
            {
                var block = new Block
                {
                    BlockName = request.BlockName,
                    DefaultStackWeightLimit = request.DefaultStackWeightLimit,
                    YardId = request.YardId,
                    MaxBays = request.MaxBays,
                    MaxRows = request.MaxRows,
                    MaxTiers = request.MaxTiers,
                    Position = request.Position?.ToList(),
                    PreferredSizeTeu = request.PreferredSizeTeu,
                    Status = "Active"
                };

                _context.Blocks.Add(block);
                await _context.SaveChangesAsync();

                if (request.BlockExceptions != null && request.BlockExceptions.Any())
                {
                    var exceptions = request.BlockExceptions.Select(e => new BlockException
                    {
                        BlockId = block.BlockId,
                        FromBay = e.FromBay,
                        ToBay = e.ToBay,
                        FromRow = e.FromRow,
                        ToRow = e.ToRow,
                        FromTier = e.FromTier,
                        ToTier = e.ToTier,
                        WeightLimitOverride = e.WeightLimitOverride,
                        Type = e.Type
                    });

                    _context.BlockExceptions.AddRange(exceptions);
                    await _context.SaveChangesAsync();
                }

                return Ok(new { message = "Block created successfully", blockId = block.BlockId });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateBlock(int id, [FromBody] UpdateBlockRequest request)
        {
            try
            {
                var block = await _context.Blocks.FindAsync(id);
                if (block == null) return NotFound(new { message = "Block not found" });

                if (request.BlockName != null) block.BlockName = request.BlockName;
                if (request.DefaultStackWeightLimit.HasValue) block.DefaultStackWeightLimit = request.DefaultStackWeightLimit.Value;
                if (request.MaxBays > 0) block.MaxBays = request.MaxBays;
                if (request.MaxRows > 0) block.MaxRows = request.MaxRows;
                if (request.MaxTiers > 0) block.MaxTiers = request.MaxTiers;
                if (request.Position != null) block.Position = request.Position.ToList();
                block.PreferredSizeTeu = request.PreferredSizeTeu;
                if (request.Status != null) block.Status = request.Status;

                if (request.BlockExceptions != null)
                {
                    var oldExceptions = await _context.BlockExceptions.Where(e => e.BlockId == id).ToListAsync();
                    _context.BlockExceptions.RemoveRange(oldExceptions);

                    var newExceptions = request.BlockExceptions.Select(e => new BlockException
                    {
                        BlockId = id,
                        FromBay = e.FromBay,
                        ToBay = e.ToBay,
                        FromRow = e.FromRow,
                        ToRow = e.ToRow,
                        FromTier = e.FromTier,
                        ToTier = e.ToTier,
                        WeightLimitOverride = e.WeightLimitOverride,
                        Type = e.Type
                    });

                    _context.BlockExceptions.AddRange(newExceptions);
                }

                await _context.SaveChangesAsync();

                return Ok(new { message = "Block updated successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteBlock(int id)
        {
            try
            {
                var block = await _context.Blocks.FindAsync(id);
                if (block == null) return NotFound(new { message = "Block not found" });

                block.Status = "Deactivated";
                await _context.SaveChangesAsync();

                return Ok(new { message = "Block deactivated successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("statistic/{yardId}")]
        public async Task<IActionResult> Statistic(int yardId)
        {
            try
            {
                using var connection = _context.Database.GetDbConnection();
                var rawItems = await connection.QueryAsync<BlockOccupancyRaw>(
                    "SELECT * FROM fn_get_blocks_occupancy(@p_yard_id)",
                    new { p_yard_id = yardId }
                );

                var result = rawItems.Select(raw =>
                {
                    var disabledZones = string.IsNullOrEmpty(raw.DisabledExceptions) || raw.DisabledExceptions == "[]"
                        ? Array.Empty<DisabledZone>()
                        : JsonSerializer.Deserialize<DisabledZone[]>(raw.DisabledExceptions,
                            new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
                          ?? Array.Empty<DisabledZone>();

                    var disabledSlots = disabledZones.Sum(z => (long)z.SlotCount);
                    long totalSlots = (long)raw.MaxBays * raw.MaxRows * raw.MaxTiers;
                    long availableSlots = Math.Max(totalSlots - disabledSlots, 0);
                    long capacityTeu = availableSlots;

                    var containerCounts = string.IsNullOrEmpty(raw.ContainerCounts) || raw.ContainerCounts == "[]"
                        ? Array.Empty<ContainerCountBySize>()
                        : JsonSerializer.Deserialize<ContainerCountBySize[]>(raw.ContainerCounts,
                            new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
                          ?? Array.Empty<ContainerCountBySize>();

                    long occupiedTeu = containerCounts.Sum(c =>
                        c.Count * GetTeuFactor(c.SizeType)
                    );

                    var occupancyRate = capacityTeu > 0
                        ? Math.Round((decimal)occupiedTeu / capacityTeu * 100, 2)
                        : 0m;

                    return new BlockOccupancy
                    {
                        BlockId = raw.BlockId,
                        BlockName = raw.BlockName,
                        YardId = raw.YardId,
                        Status = raw.Status,
                        MaxBays = raw.MaxBays,
                        MaxRows = raw.MaxRows,
                        MaxTiers = raw.MaxTiers,
                        TotalSlots = availableSlots,
                        CapacityTeu = capacityTeu,
                        OccupiedTeu = occupiedTeu,
                        OccupancyRate = occupancyRate,
                        ContainerCounts = containerCounts.ToList(),
                    };
                });

                return Ok(result);
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }


        [HttpGet("suggest-slot")]
        [Authorize]
        public async Task<IActionResult> SuggestSlot(
            [FromQuery] string isoCode,
            [FromQuery] string jobType,
            [FromQuery] int yardId,
            [FromQuery] decimal cargoWeight = 0)
        {
            var result = await _planningService.GetOptimalSlot(isoCode, cargoWeight, yardId);
            if (result == null)
            {
                return BadRequest(new { message = "Không tìm thấy vị trí tối ưu cho container này với các quy tắc hiện tại." });
            }
            return Ok(result);
        }

        /// <summary>
        /// Quy đổi size_type sang hệ số TEU.
        /// Theo chuẩn ISO 6346: ký tự đầu tiên của size_type cho biết chiều dài.
        ///   '2x' → 20ft → 1 TEU
        ///   '4x', 'Lx', 'Mx', 'Nx' → 40/45/48/54ft → 2 TEU  (tạm thời coi đều là 2 TEU)
        /// </summary>
        private static int GetTeuFactor(string sizeType)
        {
            if (string.IsNullOrWhiteSpace(sizeType)) return 1;
            return char.ToUpperInvariant(sizeType[0]) == '2' ? 1 : 2;
        }
    }
}