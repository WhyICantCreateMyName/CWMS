using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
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
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public ContainersController(DBContext context, IConfiguration config)
        {
            _context = context;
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

            var query = _context.Containers.AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
            {
                query = query.Where(c => c.IsoCode.Contains(keyword) || c.SizeType.Contains(keyword));
            }

            if (!string.IsNullOrEmpty(state))
            {
                query = query.Where(c => c.State == state);
            }

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(c => c.Status == status);
            }

            var total = await query.CountAsync();
            var items = await query
                .OrderByDescending(c => c.CreateAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            var formattedItems = items.Select(c => new
            {
                c.IsoCode,
                c.SizeType,
                c.TareWeight,
                c.MaxPayload,
                c.State,
                c.Status
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{isoCode}")]
        public async Task<IActionResult> GetContainerById(string isoCode)
        {
            var container = await _context.Containers.FindAsync(isoCode);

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
                var container = new Container
                {
                    IsoCode = request.IsoCode.Trim().ToUpper(),
                    SizeType = request.SizeType,
                    TareWeight = request.TareWeight,
                    MaxPayload = request.MaxPayload,
                    State = request.State ?? "Empty",
                    Status = "Active"
                };

                _context.Containers.Add(container);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Container created successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{isoCode}")]
        public async Task<IActionResult> UpdateContainer(string isoCode, [FromBody] UpdateContainerRequest request)
        {
            try
            {
                var container = await _context.Containers.FindAsync(isoCode);
                if (container == null) return NotFound(new { message = "Container not found" });

                if (request.SizeType != null) container.SizeType = request.SizeType;
                if (request.TareWeight.HasValue) container.TareWeight = request.TareWeight.Value;
                if (request.MaxPayload.HasValue) container.MaxPayload = request.MaxPayload.Value;
                if (request.State != null) container.State = request.State;
                if (request.Status != null) container.Status = request.Status;

                await _context.SaveChangesAsync();

                return Ok(new { message = "Container updated successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{isoCode}")]
        public async Task<IActionResult> DeleteContainer(string isoCode)
        {
            try
            {
                var container = await _context.Containers.FindAsync(isoCode);
                if (container == null) return NotFound(new { message = "Container not found" });

                // Logic sync from sp_delete_container:
                bool inLedger = await _context.InventoryLedgers.AnyAsync(il => il.IsoCode == isoCode);
                if (inLedger)
                {
                    return BadRequest(new { message = "Cannot delete container because it exists in inventory ledger" });
                }

                bool inJobs = await _context.JobOrders.AnyAsync(j => j.IsoCode == isoCode);
                if (inJobs)
                {
                    return BadRequest(new { message = "Cannot delete container because it is associated with job orders" });
                }

                container.Status = "Inactive";
                await _context.SaveChangesAsync();

                return Ok(new { message = "Container deactivated (Inactive) successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}