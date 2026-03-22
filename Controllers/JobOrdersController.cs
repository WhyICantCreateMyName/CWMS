using CWMS_API.Models;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace CWMS_API.Controllers
{
    public class CreateJobOrderRequest
    {
        public string IsoCode { get; set; } = string.Empty;
        public Guid? DriverId { get; set; }
        public int? VehicleId { get; set; }
        public string JobType { get; set; } = string.Empty;
    }

    public class UpdateJobOrderRequest
    {
        public string? IsoCode { get; set; }
        public Guid? DriverId { get; set; }
        public int? VehicleId { get; set; }
        public string? JobType { get; set; }
        public string? Status { get; set; }
        public string? EPodUrl { get; set; }
    }

    [Route("job-order")]
    [ApiController]
    [Authorize(Roles = "Admin,Dispatcher,Driver")]
    public class JobOrdersController : ControllerBase
    {
        private readonly DbHelper _dbHelper;
        private readonly int _maxLimit;
        private readonly string[] _validJobTypes = { "GateIn", "GateOut", "InternalMove" };
        private readonly string[] _validStatuses = { "Pending", "InProgress", "Completed", "Cancelled" };

        public JobOrdersController(DbHelper dbHelper, IConfiguration config)
        {
            _dbHelper = dbHelper;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        [HttpGet]
        public async Task<IActionResult> GetJobOrders(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? isoCode = null,
            [FromQuery] Guid? driverId = null,
            [FromQuery] string? status = null)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var items = await _dbHelper.QueryAsync<JobOrder>(
                "SELECT * FROM fn_get_job_orders(@p_page, @p_limit, @p_iso_code, @p_driver_id, @p_status)",
                new
                {
                    p_page = page,
                    p_limit = limit,
                    p_iso_code = isoCode,
                    p_driver_id = driverId,
                    p_status = status
                }
            );

            var total = items.FirstOrDefault()?.TotalCount ?? 0;

            var formattedItems = items.Select(j => new
            {
                j.JobId,
                j.JobType,
                j.Status,
                j.EPodUrl,
                j.CompletedAt,
                j.Container,
                j.Driver,
                j.Vehicle
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetJobOrderById(Guid id)
        {
            var jobOrder = await _dbHelper.QueryFirstOrDefaultAsync<JobOrder>(
                "SELECT * FROM fn_get_job_order(@p_job_id)",
                new { p_job_id = id }
            );

            if (jobOrder == null) return NotFound(new { message = "Job order not found" });

            return Ok(new
            {
                jobOrder.JobId,
                jobOrder.JobType,
                jobOrder.Status,
                jobOrder.EPodUrl,
                jobOrder.CompletedAt,
                jobOrder.Container,
                jobOrder.Driver,
                jobOrder.Vehicle
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateJobOrder([FromBody] CreateJobOrderRequest request)
        {
            if (!_validJobTypes.Contains(request.JobType))
            {
                return BadRequest(new { message = "Invalid job type. Must be GateIn, GateOut, or InternalMove." });
            }

            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_post_job_order",
                    new
                    {
                        p_iso_code = request.IsoCode,
                        p_driver_id = request.DriverId,
                        p_vehicle_id = request.VehicleId,
                        p_job_type = request.JobType
                    }
                );

                return Ok(new { message = "Job order created successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateJobOrder(Guid id, [FromBody] UpdateJobOrderRequest request)
        {
            if (request.JobType != null && !_validJobTypes.Contains(request.JobType))
            {
                return BadRequest(new { message = "Invalid job type. Must be GateIn, GateOut, or InternalMove." });
            }

            if (request.Status != null && !_validStatuses.Contains(request.Status))
            {
                return BadRequest(new { message = "Invalid status. Must be Pending, InProgress, Completed, or Cancelled." });
            }

            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_put_job_order",
                    new
                    {
                        p_job_id = id,
                        p_iso_code = request.IsoCode,
                        p_driver_id = request.DriverId,
                        p_vehicle_id = request.VehicleId,
                        p_job_type = request.JobType,
                        p_status = request.Status,
                        p_e_pod_url = request.EPodUrl
                    }
                );

                return Ok(new { message = "Job order updated successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteJobOrder(Guid id)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_delete_job_order",
                    new { p_job_id = id }
                );

                return Ok(new { message = "Job order cancelled successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }
    }
}