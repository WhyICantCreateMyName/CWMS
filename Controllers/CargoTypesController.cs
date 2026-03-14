using CWMS_API.Models;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace CWMS_API.Controllers
{
    public class CreateCargoTypeRequest
    {
        public string TypeName { get; set; } = string.Empty;
    }

    public class UpdateCargoTypeRequest
    {
        public string? TypeName { get; set; }
        public string? Status { get; set; }
    }

    [Route("cargo-type")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class CargoTypesController : ControllerBase
    {
        private readonly DbHelper _dbHelper;
        private readonly int _maxLimit;

        public CargoTypesController(DbHelper dbHelper, IConfiguration config)
        {
            _dbHelper = dbHelper;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        [HttpGet]
        public async Task<IActionResult> GetCargoTypes(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? status = null)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var items = await _dbHelper.QueryAsync<CargoType>(
                "SELECT * FROM fn_get_cargo_types(@p_page, @p_limit, @p_keyword, @p_status)",
                new { p_page = page, p_limit = limit, p_keyword = keyword, p_status = status }
            );

            var total = items.FirstOrDefault()?.TotalCount ?? 0;

            var formattedItems = items.Select(c => new
            {
                c.TypeId,
                c.TypeName,
                c.Status
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetCargoTypeById(short id)
        {
            var type = await _dbHelper.QueryFirstOrDefaultAsync<CargoType>(
                "SELECT * FROM fn_get_cargo_type(@p_type_id)",
                new { p_type_id = id }
            );

            if (type == null) return NotFound(new { message = "Cargo type not found" });

            return Ok(new
            {
                type.TypeId,
                type.TypeName,
                type.Status
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateCargoType([FromBody] CreateCargoTypeRequest request)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_post_cargo_type",
                    new { p_type = request.TypeName }
                );

                return Ok(new { message = "Cargo type created successfully" });
            }
            catch (PostgresException ex)
            {
                switch (ex.SqlState)
                {
                    case "23505": // unique_violation
                        return Conflict(new { message = "Cargo type with the same name already exists" });
                    default:
                        return BadRequest(new { message = ex.MessageText });
                }
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCargoType(short id, [FromBody] UpdateCargoTypeRequest request)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_put_cargo_type",
                    new
                    {
                        p_type_id = id,
                        p_type = request.TypeName,
                        p_status = request.Status
                    }
                );

                return Ok(new { message = "Cargo type updated successfully" });
            }
            catch (PostgresException ex)
            {
                switch (ex.SqlState)
                {
                    case "23505": // unique_violation
                        return Conflict(new { message = "Cargo type with the same name already exists" });
                    case "02000": // no_data
                        return BadRequest(new { message = ex.MessageText });
                    default:
                        return BadRequest(new { message = ex.MessageText });
                }
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCargoType(short id)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_delete_cargo_type",
                    new { p_type_id = id }
                );

                return Ok(new { message = "Cargo type deleted or deactivated successfully" });
            }
            catch (PostgresException ex)
            {
                switch (ex.SqlState)
                {
                    case "23503": // foreign_key_violation
                        return Conflict(new { message = ex.MessageText });
                    default:
                        return BadRequest(new { message = ex.MessageText });
                }
            }
        }
    }
}