using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using CWMS_API.Services;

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
        private readonly Containers _containersService;

        public ContainersController(Containers containersService)
        {
            _containersService = containersService;
        }

        [HttpGet]
        public async Task<IActionResult> GetContainers(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? state = null,
            [FromQuery] string? status = null)
        {
            var (total, items) = await _containersService.GetContainersAsync(page, limit, keyword, state, status);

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
            var container = await _containersService.GetContainerByIdAsync(isoCode);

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
                    IsoCode = request.IsoCode,
                    SizeType = request.SizeType,
                    TareWeight = request.TareWeight,
                    MaxPayload = request.MaxPayload,
                    State = request.State
                };

                await _containersService.CreateContainerAsync(container);

                return Ok(new { message = "Thêm mới Container thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi thêm mới Container: " + ex.Message);
            }
        }

        [HttpPut("{isoCode}")]
        public async Task<IActionResult> UpdateContainer(string isoCode, [FromBody] UpdateContainerRequest request)
        {
            try
            {
                var container = new Container
                {
                    SizeType = request.SizeType,
                    TareWeight = request.TareWeight ?? 0,
                    MaxPayload = request.MaxPayload ?? 0,
                    State = request.State,
                    Status = request.Status
                };

                await _containersService.UpdateContainerAsync(isoCode, container);

                return Ok(new { message = "Cập nhật thông tin Container thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi cập nhật Container: " + ex.Message);
            }
        }

        [HttpDelete("{isoCode}")]
        public async Task<IActionResult> DeleteContainer(string isoCode)
        {
            try
            {
                await _containersService.DeleteContainerAsync(isoCode);

                return Ok(new { message = "Xóa Container thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi xóa Container: " + ex.Message);
            }
        }
    }
}