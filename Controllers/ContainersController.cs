using CWMS_API.Models;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace CWMS_API.Controllers
{
    public class CreateContainerRequest
    {
        public string IsoCode { get; set; } = string.Empty;
        public string SizeType { get; set; } = string.Empty;
        public decimal TareWeight { get; set; }
        public decimal MaxPayload { get; set; }
        public string? State { get; set; }
    }

    public class UpdateContainerRequest
    {
        public string? SizeType { get; set; }
        public decimal? TareWeight { get; set; }
        public decimal? MaxPayload { get; set; }
        public string? State { get; set; }
        public string? Status { get; set; }
    }

    [Route("container")]
    [ApiController]
    [Authorize(Roles = "Admin,Dispatcher")]
    public class ContainersController : ControllerBase
    {
        private readonly DbHelper _dbHelper;
        private readonly int _maxLimit;

        public ContainersController(DbHelper dbHelper, IConfiguration config)
        {
            _dbHelper = dbHelper;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        [HttpGet]
        public async Task<IActionResult> GetContainers(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? state = null,
            [FromQuery] string? status = null)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var items = await _dbHelper.QueryAsync<Container>(
                "SELECT * FROM fn_get_containers(@p_page, @p_limit, @p_keyword, @p_state, @p_status)",
                new
                {
                    p_page = page,
                    p_limit = limit,
                    p_keyword = keyword,
                    p_state = state,
                    p_status = status
                }
            );

            var total = items.FirstOrDefault()?.TotalCount ?? 0;

            var formattedItems = items.Select(c => new
            {
                c.IsoCode,
                c.SizeType,
                c.TareWeight,
                c.MaxPayload,
                c.State,
                c.Status
            });

            Console.WriteLine($"Total: {total}, Page: {page}, Limit: {limit}, Returned Items: {formattedItems.Count()}");
            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{isoCode}")]
        public async Task<IActionResult> GetContainerById(string isoCode)
        {
            var container = await _dbHelper.QueryFirstOrDefaultAsync<Container>(
                "SELECT * FROM fn_get_container(@p_iso_code)",
                new { p_iso_code = isoCode }
            );

            if (container == null) return NotFound(new { message = "Container not found" });

            return Ok(new
            {
                container.IsoCode,
                container.SizeType,
                container.TareWeight,
                container.MaxPayload,
                container.State,
                container.Status
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateContainer([FromBody] CreateContainerRequest request)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_post_container",
                    new
                    {
                        p_iso_code = request.IsoCode.Trim(),
                        p_size_type = request.SizeType,
                        p_tare_weight = request.TareWeight,
                        p_max_payload = request.MaxPayload,
                        p_state = request.State
                    }
                );

                return Ok(new { message = "Container created successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }

        [HttpPut("{isoCode}")]
        public async Task<IActionResult> UpdateContainer(string isoCode, [FromBody] UpdateContainerRequest request)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_put_container",
                    new
                    {
                        p_iso_code = isoCode,
                        p_size_type = request.SizeType,
                        p_tare_weight = request.TareWeight,
                        p_max_payload = request.MaxPayload,
                        p_state = request.State,
                        p_status = request.Status
                    }
                );

                return Ok(new { message = "Container updated successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }

        [HttpDelete("{isoCode}")]
        public async Task<IActionResult> DeleteContainer(string isoCode)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_delete_container",
                    new { p_iso_code = isoCode }
                );

                return Ok(new { message = "Container deactivated successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }
    }
}