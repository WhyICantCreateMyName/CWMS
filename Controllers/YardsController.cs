using System.Text.Json;
using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace CWMS_API.Controllers
{
    public class CreateYardRequest
    {
        public string YardName { get; set; } = string.Empty;
        public IFormFile? _2dMap { get; set; }
        public string? Address { get; set; }
    }

    public class UpdateYardRequest
    {
        public string? YardName { get; set; }
        public string? Address { get; set; }
        public IFormFile? _2dMap { get; set; }
        public string? Status { get; set; }
    }

    [Route("yard")]
    [ApiController]
    [Authorize]
    public class YardsController : ControllerBase
    {
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public YardsController(DBContext context, IConfiguration config)
        {
            _context = context;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        [HttpGet]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> GetYards(
            [FromQuery] string? keyword = null,
            [FromQuery] string? status = null,
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10)
        {
            var query = _context.Yards.AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
            {
                query = query.Where(y => y.YardName.Contains(keyword) || (y.Address != null && y.Address.Contains(keyword)));
            }

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(y => y.Status == status);
            }

            var totalItems = await query.CountAsync();
            var items = await query
                .OrderBy(y => y.YardName)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            var formattedItems = items.Select(y => new
            {
                y.YardId,
                y.YardName,
                y.Address,
                _2dMapUrl = !String.IsNullOrEmpty(y.Relative2dMapUrl) ? FileHelper.GenerateDownloadLink(Request, "2D Yard Map\\" + y.Relative2dMapUrl) : null,
                y.Status
            });

            return Ok(new
            {
                data = formattedItems,
                total = totalItems,
                page = page,
                limit = limit
            });
        }


        [HttpGet("{id}")]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> GetYardById(int id)
        {
            var yard = await _context.Yards.FindAsync(id);

            if (yard == null) return NotFound(new { message = "Yard not found" });

            string? _2dMapUrl = null;
            if (!string.IsNullOrEmpty(yard.Relative2dMapUrl))
                _2dMapUrl = FileHelper.GenerateDownloadLink(Request, "2D Yard Map\\" + yard.Relative2dMapUrl);


            return Ok(new
            {
                yard.YardId,
                yard.YardName,
                yard.Address,
                _2dMapUrl = _2dMapUrl,
                yard.Status
            });
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> CreateYard([FromForm] CreateYardRequest request)
        {
            try
            {
                string? fileName = null;

                if (request._2dMap != null)
                {
                    fileName = await FileHelper.SaveFileAsync(request._2dMap, "2D Yard Map", useRandomName: true);
                }

                var yard = new Yard
                {
                    YardName = request.YardName,
                    Relative2dMapUrl = fileName,
                    Address = request.Address ?? "",
                    Status = "Active"
                };

                _context.Yards.Add(yard);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Yard created successfully", yardId = yard.YardId });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateYard(int id, [FromForm] UpdateYardRequest request)
        {
            try
            {
                var yard = await _context.Yards.FindAsync(id);
                if (yard == null) return NotFound(new { message = "Yard not found" });

                if (request._2dMap != null)
                {
                    FileHelper.DeleteFileAsync("2D Yard Map", yard.Relative2dMapUrl);
                    yard.Relative2dMapUrl = await FileHelper.SaveFileAsync(request._2dMap, "2D Yard Map", useRandomName: true);
                }

                if (request.YardName != null) yard.YardName = request.YardName;
                if (request.Address != null) yard.Address = request.Address;
                if (request.Status != null) yard.Status = request.Status;

                await _context.SaveChangesAsync();

                return Ok(new { message = "Yard updated successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteYard(int id)
        {
            try
            {
                var yard = await _context.Yards.FindAsync(id);
                if (yard == null) return NotFound(new { message = "Yard not found" });

                // Logic sync from sp_delete_yard:
                bool hasBlocks = await _context.Blocks.AnyAsync(b => b.YardId == id);
                if (hasBlocks)
                {
                    return BadRequest(new { message = "Cannot delete yard because it contains blocks" });
                }

                yard.Status = "Inactive";
                await _context.SaveChangesAsync();

                return Ok(new { message = "Yard deactivated (Inactive) successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}