using CWMS_API.Models;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace CWMS_API.Controllers
{
    public class CreateVehicleRequest
    {
        public string LicensePlate { get; set; } = string.Empty;
        public string VehicleType { get; set; } = string.Empty;
        public bool IsInternal { get; set; }
    }

    public class UpdateVehicleRequest
    {
        public string? LicensePlate { get; set; }
        public string? VehicleType { get; set; }
        public bool? IsInternal { get; set; }
        public string? Status { get; set; }
    }

    [Route("vehicle")]
    [ApiController]
    [Authorize(Roles = "Admin,Dispatcher")]
    public class VehiclesController : ControllerBase
    {
        private readonly DbHelper _dbHelper;
        private readonly int _maxLimit;

        public VehiclesController(DbHelper dbHelper, IConfiguration config)
        {
            _dbHelper = dbHelper;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        [HttpGet]
        public async Task<IActionResult> GetVehicles(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? status = null)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var items = await _dbHelper.QueryAsync<Vehicle>(
                "SELECT * FROM fn_get_vehicles(@p_page, @p_limit, @p_keyword, @p_status)",
                new { p_page = page, p_limit = limit, p_keyword = keyword, p_status = status }
            );

            var total = items.FirstOrDefault()?.TotalCount ?? 0;

            var formattedItems = items.Select(v => new
            {
                v.VehicleId,
                v.LicensePlate,
                v.VehicleType,
                v.IsInternal,
                v.Status
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetVehicleById(int id)
        {
            var vehicle = await _dbHelper.QueryFirstOrDefaultAsync<Vehicle>(
                "SELECT * FROM fn_get_vehicle(@p_vehicle_id)",
                new { p_vehicle_id = id }
            );

            if (vehicle == null) return NotFound(new { message = "Vehicle not found" });

            return Ok(new
            {
                vehicle.VehicleId,
                vehicle.LicensePlate,
                vehicle.VehicleType,
                vehicle.IsInternal,
                vehicle.Status
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateVehicle([FromBody] CreateVehicleRequest request)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_post_vehicle",
                    new
                    {
                        p_license_plate = request.LicensePlate,
                        p_vehicle_type = request.VehicleType,
                        p_is_internal = request.IsInternal
                    }
                );

                return Ok(new { message = "Vehicle created successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateVehicle(int id, [FromBody] UpdateVehicleRequest request)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_put_vehicle",
                    new
                    {
                        p_vehicle_id = id,
                        p_license_plate = request.LicensePlate,
                        p_vehicle_type = request.VehicleType,
                        p_is_internal = request.IsInternal,
                        p_status = request.Status
                    }
                );

                return Ok(new { message = "Vehicle updated successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteVehicle(int id)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_delete_vehicle",
                    new { p_vehicle_id = id }
                );

                return Ok(new { message = "Vehicle deactivated successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }
    }
}