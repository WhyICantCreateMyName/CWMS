using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using CWMS_API.Services;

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
        private readonly Vehicles _vehiclesService;

        public VehiclesController(Vehicles vehiclesService)
        {
            _vehiclesService = vehiclesService;
        }

        [HttpGet]
        public async Task<IActionResult> GetVehicles(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? status = null)
        {
            var (total, items) = await _vehiclesService.GetVehiclesAsync(page, limit, keyword, status);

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
            var vehicle = await _vehiclesService.GetVehicleByIdAsync(id);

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
                    IsInternal = request.IsInternal
                };

                var created = await _vehiclesService.CreateVehicleAsync(vehicle);

                return Ok(new { message = "Thêm mới phương tiện thành công", vehicleId = created.VehicleId });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi thêm mới phương tiện: " + ex.Message);
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateVehicle(int id, [FromBody] UpdateVehicleRequest request)
        {
            try
            {
                var vehicle = new Vehicle
                {
                    LicensePlate = request.LicensePlate,
                    VehicleType = request.VehicleType,
                    IsInternal = request.IsInternal,
                    Status = request.Status
                };

                await _vehiclesService.UpdateVehicleAsync(id, vehicle);

                return Ok(new { message = "Cập nhật thông tin phương tiện thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi cập nhật phương tiện: " + ex.Message);
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteVehicle(int id)
        {
            try
            {
                await _vehiclesService.DeleteVehicleAsync(id);

                return Ok(new { message = "Xóa phương tiện thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi xóa phương tiện: " + ex.Message);
            }
        }
    }
}