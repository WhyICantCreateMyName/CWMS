using CWMS_API.Models;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System.Text.Json;

namespace CWMS_API.Controllers
{
    public class CreateBlockRequest
    {
        public string BlockName { get; set; } = string.Empty;
        public decimal WeightLimit { get; set; }
        public int YardId { get; set; }
        public short? TypeId { get; set; }
        public string[][][]? Shape { get; set; }
    }

    public class UpdateBlockRequest
    {
        public string? BlockName { get; set; }
        public decimal? WeightLimit { get; set; }
        public short? TypeId { get; set; }
        public string[][][]? Shape { get; set; }
        public string? Status { get; set; }
    }

    [Route("block")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class BlocksController : ControllerBase
    {
        private readonly DbHelper _dbHelper;
        private readonly int _maxLimit;

        public BlocksController(DbHelper dbHelper, IConfiguration config)
        {
            _dbHelper = dbHelper;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        [HttpGet]
        public async Task<IActionResult> GetBlocks(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] int? yardId = null,
            [FromQuery] string? status = "Active")
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var items = await _dbHelper.QueryAsync<Block>(
                "SELECT * FROM fn_get_blocks(@p_page, @p_limit, @p_keyword, @p_yard_id, @p_status)",
                new
                {
                    p_page = page,
                    p_limit = limit,
                    p_keyword = keyword,
                    p_yard_id = yardId,
                    p_status = status
                }
            );

            var total = items.FirstOrDefault()?.TotalCount ?? 0;

            var formattedItems = items.Select(b => new
            {
                b.BlockId,
                b.BlockName,
                b.WeightLimit,
                b.Yard,
                b.CargoType,
                Shape = string.IsNullOrEmpty(b.Shape) ? null : JsonSerializer.Deserialize<string[][][]>(b.Shape),
                b.Status
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> GetBlockById(int id)
        {
            var block = await _dbHelper.QueryFirstOrDefaultAsync<Block>(
                "SELECT * FROM fn_get_block(@p_block_id)",
                new { p_block_id = id }
            );

            if (block == null) return NotFound(new { message = "Block not found" });

            return Ok(new
            {
                block.BlockId,
                block.BlockName,
                block.WeightLimit,
                block.Yard,
                block.CargoType,
                Shape = string.IsNullOrEmpty(block.Shape) ? null : JsonSerializer.Deserialize<string[][][]>(block.Shape),
                block.Status
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateBlock([FromBody] CreateBlockRequest request)
        {
            try
            {
                var shapeJson = request.Shape != null ? JsonSerializer.Serialize(request.Shape) : null;

                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_post_block",
                    new
                    {
                        p_block_name = request.BlockName,
                        p_weight_limit = request.WeightLimit,
                        p_yard_id = request.YardId,
                        p_type_id = request.TypeId,
                        p_shape = shapeJson
                    }
                );

                return Ok(new { message = "Block created successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateBlock(int id, [FromBody] UpdateBlockRequest request)
        {
            try
            {
                var shapeJson = request.Shape != null ? JsonSerializer.Serialize(request.Shape) : null;

                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_put_block",
                    new
                    {
                        p_block_id = id,
                        p_block_name = request.BlockName,
                        p_weight_limit = request.WeightLimit,
                        p_type_id = request.TypeId,
                        p_shape = shapeJson,
                        p_status = request.Status
                    }
                );

                return Ok(new { message = "Block updated successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteBlock(int id)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_delete_block",
                    new { p_block_id = id }
                );

                return Ok(new { message = "Block deactivated successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }
    }
}