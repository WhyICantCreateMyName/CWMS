using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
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
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public VehiclesController(DBContext context, IConfiguration config)
        {
            _context = context;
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

            var query = _context.Vehicles.AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
            {
                query = query.Where(v => v.LicensePlate.Contains(keyword) || v.VehicleType.Contains(keyword));
            }

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(v => v.Status == status);
            }

            var total = await query.CountAsync();
            var items = await query
                .OrderByDescending(v => v.CreateAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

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
            var vehicle = await _context.Vehicles.FindAsync(id);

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
                var vehicle = new Vehicle
                {
                    LicensePlate = request.LicensePlate,
                    VehicleType = request.VehicleType,
                    IsInternal = request.IsInternal,
                    Status = "Active"
                };

                _context.Vehicles.Add(vehicle);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Vehicle created successfully", vehicleId = vehicle.VehicleId });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateVehicle(int id, [FromBody] UpdateVehicleRequest request)
        {
            try
            {
                var vehicle = await _context.Vehicles.FindAsync(id);
                if (vehicle == null) return NotFound(new { message = "Vehicle not found" });

                if (request.LicensePlate != null) vehicle.LicensePlate = request.LicensePlate;
                if (request.VehicleType != null) vehicle.VehicleType = request.VehicleType;
                if (request.IsInternal.HasValue) vehicle.IsInternal = request.IsInternal.Value;
                if (request.Status != null) vehicle.Status = request.Status;

                await _context.SaveChangesAsync();

                return Ok(new { message = "Vehicle updated successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteVehicle(int id)
        {
            try
            {
                var vehicle = await _context.Vehicles.FindAsync(id);
                if (vehicle == null) return NotFound(new { message = "Vehicle not found" });

                // Logic sync from sp_delete_vehicle:
                bool hasJobs = await _context.JobOrders.AnyAsync(j => j.VehicleId == id);
                if (hasJobs)
                {
                    return BadRequest(new { message = "Cannot delete vehicle because it is used in job orders" });
                }

                vehicle.Status = "Inactive";
                await _context.SaveChangesAsync();

                return Ok(new { message = "Vehicle deactivated (Inactive) successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}