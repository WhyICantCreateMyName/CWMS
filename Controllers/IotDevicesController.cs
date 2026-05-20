using CWMS_API.Models;
using Microsoft.AspNetCore.Mvc;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using CWMS_API.Services;

namespace CWMS_API.Controllers
{
    public class CreateIotDeviceRequest
    {
        public string MacAddress { get; set; } = null!;
        public string? DeviceName { get; set; }
    }

    public class UpdateIotDeviceRequest
    {
        public string? DeviceName { get; set; }
        public string? Status { get; set; } // AVAILABLE, IN_USE, MAINTENANCE, LOST
        public string? ContainerIsoCode { get; set; }
    }

    public class PairIotDeviceRequest
    {
        public string MacAddress { get; set; } = null!;
        public string? ContainerIsoCode { get; set; } // Nếu null hoặc rỗng là unpair
    }

    [Route("iot-device")]
    [ApiController]
    [Authorize]
    public class IotDevicesController : ControllerBase
    {
        private readonly Services.IotDevices _iotService;
        private readonly IWebHostEnvironment _env;

        public IotDevicesController(Services.IotDevices iotService, IWebHostEnvironment env)
        {
            _iotService = iotService;
            _env = env;
        }

        [Authorize(Roles = "Admin,Dispatcher")]
        [HttpGet]
        public async Task<IActionResult> GetIotDevices(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? status = null)
        {
            var (total, items) = await _iotService.GetIotDevicesAsync(page, limit, keyword, status);

            var formattedItems = items.Select(d => new
            {
                d.MacAddress,
                d.DeviceName,
                d.Status,
                d.LastSeen,
                d.ContainerIsoCode
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [Authorize(Roles = "Admin,Dispatcher")]
        [HttpGet("status")]
        public async Task<IActionResult> GetStatus()
        {
            var result = await _iotService.GetStatusAsync();
            return Ok(result);
        }

        [Authorize(Roles = "Admin,Dispatcher,Gatekeeper")]
        [HttpPost("action/pair")]
        public async Task<IActionResult> Pair([FromBody] PairIotDeviceRequest request)
        {
            var device = await _iotService.PairAsync(request.MacAddress, request.ContainerIsoCode);
            return Ok(new { message = "Ghép nối thiết bị thành công", device });
        }

        [Authorize(Roles = "Admin,Dispatcher")]
        [HttpGet("{macAddress}")]
        public async Task<ActionResult<IotDevice>> GetIotDevice(string macAddress)
        {
            var device = await _iotService.GetIotDeviceAsync(macAddress);

            return Ok(new
            {
                device.MacAddress,
                device.DeviceName,
                device.Status,
                device.LastSeen,
                device.ContainerIsoCode
            });
        }

        [Authorize(Roles = "Admin,Dispatcher")]
        [HttpPost]
        public async Task<ActionResult<IotDevice>> PostIotDevice([FromBody] CreateIotDeviceRequest request)
        {
            var device = new IotDevice
            {
                MacAddress = request.MacAddress,
                DeviceName = request.DeviceName
            };

            var created = await _iotService.CreateIotDeviceAsync(device);

            return CreatedAtAction("GetIotDevice", new { macAddress = created.MacAddress }, new
            {
                created.MacAddress,
                created.DeviceName,
                created.Status,
                created.LastSeen,
                created.ContainerIsoCode
            });
        }

        [Authorize(Roles = "Admin,Dispatcher")]
        [HttpPut("{macAddress}")]
        public async Task<IActionResult> PutIotDevice(string macAddress, [FromBody] UpdateIotDeviceRequest request)
        {
            var updated = await _iotService.UpdateIotDeviceAsync(macAddress, request.DeviceName, request.Status, request.ContainerIsoCode);

            return Ok(new
            {
                updated.MacAddress,
                updated.DeviceName,
                updated.Status,
                updated.LastSeen,
                updated.ContainerIsoCode
            });
        }

        [Authorize(Roles = "Admin,Dispatcher")]
        [HttpDelete("{macAddress}")]
        public async Task<IActionResult> DeleteIotDevice(string macAddress)
        {
            await _iotService.DeleteIotDeviceAsync(macAddress);
            return Ok(new { message = "Xóa thiết bị thành công" });
        }

        [Authorize(Roles = "Admin,Dispatcher")]
        [HttpPost("{macAddress}/wake")]
        public async Task<IActionResult> Wake(string macAddress)
        {
            await _iotService.WakeAsync(macAddress);
            return Ok(new { message = "Đã gửi lệnh Đánh thức tới thiết bị" });
        }

        [Authorize(Roles = "Admin,Dispatcher")]
        [HttpPost("{macAddress}/sleep")]
        public async Task<IActionResult> Sleep(string macAddress)
        {
            await _iotService.SleepAsync(macAddress);
            return Ok(new { message = "Đã gửi lệnh Ngủ tới thiết bị" });
        }

        [Authorize(Roles = "Admin,Dispatcher")]
        [HttpPost("{macAddress}/identify")]
        public async Task<IActionResult> Identify(string macAddress)
        {
            await _iotService.IdentifyAsync(macAddress);
            return Ok(new { message = "Đã gửi lệnh Nhận diện tới thiết bị" });
        }

        [Authorize(Roles = "Admin,Dispatcher")]
        [HttpPost("update")]
        public async Task<IActionResult> UpdateFirmware([FromForm] IFormFile file, [FromForm] List<string> macAddresses)
        {
            if (file == null || file.Length == 0) throw new AppException("File tải lên trống.", System.Net.HttpStatusCode.BadRequest);
            if (macAddresses == null || macAddresses.Count == 0) throw new AppException("Chưa chọn thiết bị nào để cập nhật.", System.Net.HttpStatusCode.BadRequest);
            if (!file.FileName.EndsWith(".bin")) throw new AppException("Chỉ chấp nhận file định dạng .bin", System.Net.HttpStatusCode.BadRequest);

            var firmwareDir = Path.Combine(_env.WebRootPath, "firmware");
            if (!Directory.Exists(firmwareDir)) Directory.CreateDirectory(firmwareDir);

            var fileName = $"{Guid.NewGuid()}_{file.FileName}";
            var filePath = Path.Combine(firmwareDir, fileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            var request = HttpContext.Request;
            var baseUrl = $"{request.Scheme}://{request.Host}{request.PathBase}";
            var fileUrl = $"{baseUrl}/firmware/{fileName}";

            await _iotService.UpdateFirmwareAsync(fileUrl, macAddresses);

            return Ok(new { message = $"Đã tải lên Firmware và gửi lệnh cập nhật tới {macAddresses.Count} thiết bị", url = fileUrl });
        }
    }
}
