using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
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
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public CargoTypesController(DBContext context, IConfiguration config)
        {
            _context = context;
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

            var query = _context.CargoTypes.AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
                query = query.Where(t => t.Type.Contains(keyword));

            if (!string.IsNullOrEmpty(status))
                query = query.Where(t => t.Status == status);

            var total = await query.CountAsync();
            var items = await query
                .OrderBy(t => t.TypeId)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            var formattedItems = items.Select(t => new
            {
                t.TypeId,
                t.Type,
                t.Status,
                t.CreateAt
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetCargoTypeById(short id)
        {
            var type = await _context.CargoTypes.FindAsync(id);

            if (type == null) return NotFound(new { message = "Cargo type not found" });

            return Ok(new
            {
                type.TypeId,
                TypeName = type.Type,
                type.Status
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateCargoType([FromBody] CreateCargoTypeRequest request)
        {
            try
            {
                var cargoType = new CargoType
                {
                    Type = request.TypeName,
                    Status = "Active",
                    CreateAt = DateTime.UtcNow
                };

                _context.CargoTypes.Add(cargoType);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Cargo type created successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCargoType(short id, [FromBody] UpdateCargoTypeRequest request)
        {
            try
            {
                var cargoType = await _context.CargoTypes.FindAsync(id);
                if (cargoType == null) return NotFound(new { message = "Cargo type not found" });

                if (request.TypeName != null) cargoType.Type = request.TypeName;
                if (request.Status != null) cargoType.Status = request.Status;

                await _context.SaveChangesAsync();

                return Ok(new { message = "Cargo type updated successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCargoType(short id)
        {
            try
            {
                var cargoType = await _context.CargoTypes.FindAsync(id);
                if (cargoType == null) return NotFound(new { message = "Cargo type not found" });

                bool inLedger = await _context.InventoryLedgers.AnyAsync(il => il.TypeId == id);
                bool olderThan1Day = cargoType.CreateAt <= DateTime.UtcNow.AddDays(-1);

                if (inLedger || olderThan1Day)
                {
                    cargoType.Status = "Inactive";
                    await _context.SaveChangesAsync();
                    return Ok(new { message = "Cargo type deactivated (Inactive) due to existing references or age > 24h" });
                }
                else
                {
                    _context.CargoTypes.Remove(cargoType);
                    await _context.SaveChangesAsync();
                    return Ok(new { message = "Cargo type deleted permanently (created < 24h and no references)" });
                }
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}