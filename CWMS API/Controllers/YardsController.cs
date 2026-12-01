using System.Text.Json;
using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using CWMS_API.Services;

namespace CWMS_API.Controllers
{
    public class CreateYardRequest
    {
        public string YardName { get; set; } = string.Empty;
        public IFormFile? _2dMap { get; set; }
        public string? Address { get; set; }
        public decimal? Latitude { get; set; }
        public decimal? Longitude { get; set; }
    }

    public class UpdateYardRequest
    {
        public string? YardName { get; set; }
        public string? Address { get; set; }
        public IFormFile? _2dMap { get; set; }
        public string? Status { get; set; }
        public decimal? Latitude { get; set; }
        public decimal? Longitude { get; set; }
    }

    [Route("yard")]
    [ApiController]
    [Authorize]
    public class YardsController : ControllerBase
    {
        private readonly Yards _yardsService;

        public YardsController(Yards yardsService)
        {
            _yardsService = yardsService;
        }

        [HttpGet]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> GetYards(
            [FromQuery] string? keyword = null,
            [FromQuery] string? status = null)
        {
            var (totalItems, items) = await _yardsService.GetYardsAsync(keyword, status);

            var formattedItems = items.Select(y => new
            {
                y.YardId,
                y.YardName,
                y.Address,
                _2dMapUrl = !String.IsNullOrEmpty(y.Relative2dMapUrl) ? FileHelper.GenerateDownloadLink(Request, "2D Yard Map\\" + y.Relative2dMapUrl) : null,
                y.Latitude,
                y.Longitude,
                y.Status
            });

            return Ok(new
            {
                data = formattedItems,
                total = totalItems
            });
        }

        [HttpGet("{id}")]
        [Authorize(Roles = "Admin,Dispatcher")]
        public async Task<IActionResult> GetYardById(int id)
        {
            var yard = await _yardsService.GetYardByIdAsync(id);

            string? _2dMapUrl = null;
            if (!string.IsNullOrEmpty(yard.Relative2dMapUrl))
                _2dMapUrl = FileHelper.GenerateDownloadLink(Request, "2D Yard Map\\" + yard.Relative2dMapUrl);

            return Ok(new
            {
                yard.YardId,
                yard.YardName,
                yard.Address,
                _2dMapUrl = _2dMapUrl,
                yard.Latitude,
                yard.Longitude,
                yard.Status
            });
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> CreateYard([FromForm] CreateYardRequest request)
        {
            try
            {
                var yard = new Yard
                {
                    YardName = request.YardName,
                    Address = request.Address ?? "",
                    Latitude = request.Latitude,
                    Longitude = request.Longitude
                };

                var created = await _yardsService.CreateYardAsync(yard, request._2dMap);

                return Ok(new { message = "Thêm mới bãi thành công", yardId = created.YardId });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi thêm mới bãi: " + ex.Message);
            }
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateYard(int id, [FromForm] UpdateYardRequest request)
        {
            try
            {
                var yard = new Yard
                {
                    YardName = request.YardName,
                    Address = request.Address,
                    Status = request.Status,
                    Latitude = request.Latitude,
                    Longitude = request.Longitude
                };

                await _yardsService.UpdateYardAsync(id, yard, request._2dMap);

                return Ok(new { message = "Cập nhật thông tin bãi thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi cập nhật bãi: " + ex.Message);
            }
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteYard(int id)
        {
            try
            {
                await _yardsService.DeleteYardAsync(id);

                return Ok(new { message = "Xóa bãi thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi xóa bãi: " + ex.Message);
            }
        }
    }
}