using CWMS_API.Models;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using static Microsoft.Extensions.Logging.EventSource.LoggingEventSource;

namespace CWMS_API.Controllers
{
    public class CreateYardRequest
    {
        public string YardName { get; set; } = string.Empty;
        public string? Address { get; set; }
    }

    public class UpdateYardRequest
    {
        public string? YardName { get; set; }
        public string? Address { get; set; }
        public string? Status { get; set; }
    }

    [Route("yard")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class YardsController : ControllerBase
    {
        private readonly DbHelper _dbHelper;
        private readonly int _maxLimit;

        public YardsController(DbHelper dbHelper, IConfiguration config)
        {
            _dbHelper = dbHelper;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        [HttpGet]
        public async Task<IActionResult> GetYards(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? status = null)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var items = await _dbHelper.QueryAsync<Yard>(
                "SELECT * FROM fn_get_yards(@p_page, @p_limit, @p_keyword, @p_status)",
                new { p_page = page, p_limit = limit, p_keyword = keyword, p_status = status }
            );

            var total = items.FirstOrDefault()?.TotalCount ?? 0;

            var formattedItems = items.Select(y => new
            {
                y.YardId,
                y.YardName,
                y.Address,
                y.Status
            });


            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetYardById(int id)
        {
            var yard = await _dbHelper.QueryFirstOrDefaultAsync<Yard>(
                "SELECT * FROM fn_get_yard(@p_yard_id)",
                new { p_yard_id = id }
            );

            if (yard == null) return NotFound(new { message = "Yard not found" });

            return Ok(yard);
        }

        [HttpPost]
        public async Task<IActionResult> CreateYard([FromBody] CreateYardRequest request)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_post_yard",
                    new { p_yard_name = request.YardName, p_address = request.Address }
                );

                return Ok(new { message = "Yard created successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateYard(int id, [FromBody] UpdateYardRequest request)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_put_yard",
                    new
                    {
                        p_yard_id = id,
                        p_yard_name = request.YardName,
                        p_address = request.Address,
                        p_status = request.Status
                    }
                );

                return Ok(new { message = "Yard updated successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteYard(int id)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_delete_yard",
                    new { p_yard_id = id }
                );

                return Ok(new { message = "Yard deactivated successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }
    }
}