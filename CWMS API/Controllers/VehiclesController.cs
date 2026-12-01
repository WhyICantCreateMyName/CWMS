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
    }

    public class UpdateVehicleRequest
    {
        public string? LicensePlate { get; set; }
        public string? VehicleType { get; set; }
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
                v.Status,
                Driver = v.Driver == null ? null : new
                {
                    v.Driver.DriverId,
                    v.Driver.IsInternal,
                    FullName = v.Driver.IsInternal ? v.Driver.User!.FullName : v.Driver.FullName,
                    Phone = v.Driver.IsInternal ? v.Driver.User!.Phone : v.Driver.Phone,
                    UserId = v.Driver.UserId,
                    Email = v.Driver.IsInternal ? v.Driver.User!.Email : null
                }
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
                vehicle.Status,
                Driver = vehicle.Driver == null ? null : new
                {
                    vehicle.Driver.DriverId,
                    vehicle.Driver.IsInternal,
                    FullName = vehicle.Driver.IsInternal ? vehicle.Driver.User!.FullName : vehicle.Driver.FullName,
                    Phone = vehicle.Driver.IsInternal ? vehicle.Driver.User!.Phone : vehicle.Driver.Phone,
                    UserId = vehicle.Driver.UserId,
                    Email = vehicle.Driver.IsInternal ? vehicle.Driver.User!.Email : null
                }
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
                    VehicleType = request.VehicleType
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