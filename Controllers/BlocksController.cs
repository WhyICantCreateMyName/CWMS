using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
using Dapper;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System.Text.Json;
using CWMS_API.Services;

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
        private readonly Blocks _blocksService;

        public BlocksController(Blocks blocksService)
        {
            _blocksService = blocksService;
        }

        [HttpGet]
        public async Task<IActionResult> GetBlocks([FromQuery] int yardId)
        {
            var blocks = await _blocksService.GetBlocksAsync(yardId);
            var blockIds = blocks.Select(b => b.BlockId).ToList();
            var allExceptions = await _blocksService.GetBlockExceptionsAsync(blockIds);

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
            var block = await _blocksService.GetBlockByIdAsync(id);
            var exceptions = await _blocksService.GetBlockExceptionsForBlockAsync(id);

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

        [HttpGet("{id}/occupancy")]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> GetBlockOccupancy(int id)
        {
            var occupancy = await _blocksService.GetBlockOccupancyAsync(id);
            return Ok(occupancy);
        }

        [HttpGet("{id}/top-tier-map")]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> GetTopTierMap(int id)
        {
            var map = await _blocksService.GetTopTierMapAsync(id);
            return Ok(map);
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
                    PreferredSizeTeu = request.PreferredSizeTeu
                };

                var exceptions = request.BlockExceptions?.Select(e => new BlockException
                {
                    FromBay = e.FromBay,
                    ToBay = e.ToBay,
                    FromRow = e.FromRow,
                    ToRow = e.ToRow,
                    FromTier = e.FromTier,
                    ToTier = e.ToTier,
                    WeightLimitOverride = e.WeightLimitOverride,
                    Type = e.Type
                }).ToList();

                var created = await _blocksService.CreateBlockAsync(block, exceptions);

                return Ok(new { message = "Thêm mới block thành công", blockId = created.BlockId });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi thêm mới block: " + ex.Message);
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateBlock(int id, [FromBody] UpdateBlockRequest request)
        {
            try
            {
                var block = new Block
                {
                    BlockName = request.BlockName,
                    DefaultStackWeightLimit = request.DefaultStackWeightLimit ?? 0,
                    MaxBays = request.MaxBays,
                    MaxRows = request.MaxRows,
                    MaxTiers = request.MaxTiers,
                    Position = request.Position?.ToList(),
                    PreferredSizeTeu = request.PreferredSizeTeu,
                    Status = request.Status
                };

                var exceptions = request.BlockExceptions?.Select(e => new BlockException
                {
                    FromBay = e.FromBay,
                    ToBay = e.ToBay,
                    FromRow = e.FromRow,
                    ToRow = e.ToRow,
                    FromTier = e.FromTier,
                    ToTier = e.ToTier,
                    WeightLimitOverride = e.WeightLimitOverride,
                    Type = e.Type
                }).ToList();

                await _blocksService.UpdateBlockAsync(id, block, exceptions);

                return Ok(new { message = "Cập nhật thông tin block thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi cập nhật block: " + ex.Message);
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteBlock(int id)
        {
            try
            {
                await _blocksService.DeleteBlockAsync(id);

                return Ok(new { message = "Xóa block thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi xóa block: " + ex.Message);
            }
        }

        [HttpGet("statistic/{yardId}")]
        public async Task<IActionResult> Statistic(int yardId)
        {
            try
            {
                var statistics = await _blocksService.GetBlockStatisticsAsync(yardId);
                return Ok(statistics);
            }
            catch (PostgresException ex)
            {
                throw new AppException("Lỗi lấy thống kê: " + ex.MessageText);
            }
        }

        [HttpGet("suggest-slot")]
        [Authorize]
        public async Task<IActionResult> SuggestSlot(
            [FromQuery] string isoCode,
            [FromQuery] string jobType,
            [FromQuery] int yardId,
            [FromQuery] decimal cargoWeight = 0,
            [FromQuery] bool isReefer = false)
        {
            var result = await _blocksService.SuggestSlotAsync(isoCode, cargoWeight, yardId, isReefer);
            if (result == null)
            {
                throw new AppException("Không tìm thấy vị trí tối ưu cho container này với các quy tắc hiện tại.", System.Net.HttpStatusCode.BadRequest);
            }
            return Ok(result);
        }
    }
}