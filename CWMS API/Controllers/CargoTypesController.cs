using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using CWMS_API.Services;

namespace CWMS_API.Controllers
{
    public class CreateCargoTypeRequest
    {
        public string Type { get; set; } = string.Empty;
        public decimal? MinTemperature { get; set; }
        public decimal? MaxTemperature { get; set; }
        public decimal? MinHumidity { get; set; }
        public decimal? MaxHumidity { get; set; }
    }

    public class UpdateCargoTypeRequest
    {
        public string? Type { get; set; }
        public string? Status { get; set; }
        public decimal? MinTemperature { get; set; }
        public decimal? MaxTemperature { get; set; }
        public decimal? MinHumidity { get; set; }
        public decimal? MaxHumidity { get; set; }
    }

    [Route("cargo-type")]
    [ApiController]
    [Authorize(Roles = "Admin,Dispatcher")]
    public class CargoTypesController : ControllerBase
    {
        private readonly CargoTypes _cargoTypesService;

        public CargoTypesController(CargoTypes cargoTypesService)
        {
            _cargoTypesService = cargoTypesService;
        }

        [HttpGet]
        public async Task<IActionResult> GetCargoTypes(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? status = null)
        {
            var (total, items) = await _cargoTypesService.GetCargoTypesAsync(page, limit, keyword, status);

            var formattedItems = items.Select(t => new
            {
                t.TypeId,
                t.Type,
                t.Status,
                t.CreateAt,
                t.MinTemperature,
                t.MaxTemperature,
                t.MinHumidity,
                t.MaxHumidity
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetCargoTypeById(short id)
        {
            var type = await _cargoTypesService.GetCargoTypeByIdAsync(id);

            return Ok(new
            {
                type.TypeId,
                type.Type,
                type.Status,
                type.MinTemperature,
                type.MaxTemperature,
                type.MinHumidity,
                type.MaxHumidity
            });
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> CreateCargoType([FromBody] CreateCargoTypeRequest request)
        {
            try
            {
                var cargoType = new CargoType
                {
                    Type = request.Type,
                    MinTemperature = request.MinTemperature,
                    MaxTemperature = request.MaxTemperature,
                    MinHumidity = request.MinHumidity,
                    MaxHumidity = request.MaxHumidity
                };

                await _cargoTypesService.CreateCargoTypeAsync(cargoType);

                return Ok(new { message = "Thêm mới loại hàng hóa thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi thêm mới loại hàng hóa: " + ex.Message);
            }
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateCargoType(short id, [FromBody] UpdateCargoTypeRequest request)
        {
            try
            {
                var cargoType = new CargoType
                {
                    Type = request.Type,
                    Status = request.Status,
                    MinTemperature = request.MinTemperature,
                    MaxTemperature = request.MaxTemperature,
                    MinHumidity = request.MinHumidity,
                    MaxHumidity = request.MaxHumidity
                };

                await _cargoTypesService.UpdateCargoTypeAsync(id, cargoType);

                return Ok(new { message = "Cập nhật thông tin loại hàng hóa thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi cập nhật loại hàng hóa: " + ex.Message);
            }
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteCargoType(short id)
        {
            try
            {
                bool olderThan1Day = await _cargoTypesService.DeleteCargoTypeAsync(id);

                if (olderThan1Day)
                {
                    return Ok(new { message = "Loại hàng hóa đã được vô hiệu hóa (tồn tại > 24h)" });
                }
                else
                {
                    return Ok(new { message = "Xóa loại hàng hóa thành công" });
                }
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi xóa loại hàng hóa: " + ex.Message);
            }
        }
    }
}