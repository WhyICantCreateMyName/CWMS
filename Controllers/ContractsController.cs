using CWMS_API.Models;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace CWMS_API.Controllers
{
    public class CreateContractRequest
    {
        public Guid CustomerId { get; set; }
        public string ContractNumber { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public decimal Lolo20ftFee { get; set; }
        public decimal Lolo40ftFee { get; set; }
        public decimal Lolo45ftFee { get; set; }
        public int FreeDays { get; set; }
        public int Tier1MaxDay { get; set; }
        public decimal Tier1Fee { get; set; }
        public int Tier2MaxDay { get; set; }
        public decimal Tier2Fee { get; set; }
        public decimal Tier3Fee { get; set; }
        public decimal ReeferPowerFee { get; set; }
    }

    public class UpdateContractRequest
    {
        public string? ContractNumber { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public decimal? Lolo20ftFee { get; set; }
        public decimal Lolo40ftFee { get; set; }
        public decimal Lolo45ftFee { get; set; }
        public int? FreeDays { get; set; }
        public int? Tier1MaxDay { get; set; }
        public decimal? Tier1Fee { get; set; }
        public int? Tier2MaxDay { get; set; }
        public decimal? Tier2Fee { get; set; }
        public decimal? Tier3Fee { get; set; }
        public decimal? ReeferPowerFee { get; set; }
        public string? Status { get; set; }
    }

    [Route("contract")]
    [ApiController]
    [Authorize(Roles = "Admin,Dispatcher")]
    public class ContractsController : ControllerBase
    {
        private readonly DbHelper _dbHelper;
        private readonly int _maxLimit;

        public ContractsController(DbHelper dbHelper, IConfiguration config)
        {
            _dbHelper = dbHelper;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        [HttpGet]
        public async Task<IActionResult> GetContracts(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] Guid? customerId = null,
            [FromQuery] string? status = null)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var items = await _dbHelper.QueryAsync<Contract>(
                "SELECT * FROM fn_get_contracts(@p_page, @p_limit, @p_keyword, @p_customer_id, @p_status)",
                new
                {
                    p_page = page,
                    p_limit = limit,
                    p_keyword = keyword,
                    p_customer_id = customerId,
                    p_status = status
                }
            );

            var total = items.FirstOrDefault()?.TotalCount ?? 0;

            var formattedItems = items.Select(c => new
            {
                c.ContractId,
                c.ContractNumber,
                c.StartDate,
                c.EndDate,
                c.Lolo20ftFee,
                c.Lolo40ftFee,
                c.Lolo45ftFee,
                c.FreeDays,
                c.Tier1MaxDay,
                c.Tier1Fee,
                c.Tier2MaxDay,
                c.Tier2Fee,
                c.Tier3Fee,
                c.ReeferPowerFee,
                c.Status,
                c.Customer
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetContractById(Guid id)
        {
            var contract = await _dbHelper.QueryFirstOrDefaultAsync<Contract>(
                "SELECT * FROM fn_get_contract(@p_contract_id)",
                new { p_contract_id = id }
            );

            if (contract == null) return NotFound(new { message = "Contract not found" });

            return Ok(new
            {
                contract.ContractId,
                contract.ContractNumber,
                contract.StartDate,
                contract.EndDate,
                contract.Lolo20ftFee,
                contract.Lolo40ftFee,
                contract.Lolo45ftFee,
                contract.FreeDays,
                contract.Tier1MaxDay,
                contract.Tier1Fee,
                contract.Tier2MaxDay,
                contract.Tier2Fee,
                contract.Tier3Fee,
                contract.ReeferPowerFee,
                contract.Status,
                contract.Customer
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateContract([FromBody] CreateContractRequest request)
        {
            if (request.StartDate > request.EndDate)
            {
                return BadRequest(new { message = "Start date cannot be greater than end date" });
            }

            if (request.Tier1MaxDay <= request.FreeDays)
            {
                return BadRequest(new { message = "Tier 1 max day must be strictly greater than free days" });
            }

            if (request.Tier2MaxDay <= request.Tier1MaxDay)
            {
                return BadRequest(new { message = "Tier 2 max day must be strictly greater than tier 1 max day" });
            }

            var customerExists = await _dbHelper.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM customers WHERE customer_id = @Id)",
                new { Id = request.CustomerId }
            );

            if (!customerExists)
            {
                return BadRequest(new { message = "Customer not found" });
            }

            var contractExists = await _dbHelper.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM contracts WHERE contract_number = @Num)",
                new { Num = request.ContractNumber }
            );

            if (contractExists)
            {
                return BadRequest(new { message = "Contract number already exists" });
            }

            await _dbHelper.ExecuteProcedureNonQueryAsync(
                "sp_post_contract",
                new
                {
                    p_customer_id = request.CustomerId,
                    p_contract_number = request.ContractNumber,
                    p_start_date = request.StartDate,
                    p_end_date = request.EndDate,
                    p_lolo_20ft_fee = request.Lolo20ftFee,
                    p_lolo_40ft_fee = request.Lolo40ftFee,
                    p_lolo_45ft_fee = request.Lolo45ftFee,
                    p_free_days = request.FreeDays,
                    p_tier1_max_day = request.Tier1MaxDay,
                    p_tier1_fee = request.Tier1Fee,
                    p_tier2_max_day = request.Tier2MaxDay, 
                    p_tier2_fee = request.Tier2Fee,
                    p_tier3_fee = request.Tier3Fee,
                    p_reefer_power_fee = request.ReeferPowerFee
                }
            );

            return Ok(new { message = "Contract created successfully" });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateContract(Guid id, [FromBody] UpdateContractRequest request)
        {
            var contractExists = await _dbHelper.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM contracts WHERE contract_id = @Id)",
                new { Id = id }
            );

            if (!contractExists)
            {
                return NotFound(new { message = "Contract not found" });
            }

            if (!string.IsNullOrEmpty(request.ContractNumber))
            {
                var numberConflict = await _dbHelper.ExecuteScalarAsync<bool>(
                    "SELECT EXISTS(SELECT 1 FROM contracts WHERE contract_number = @Num AND contract_id != @Id)",
                    new { Num = request.ContractNumber, Id = id }
                );

                if (numberConflict)
                {
                    return BadRequest(new { message = "Contract number already exists" });
                }
            }

            if (request.StartDate.HasValue && request.EndDate.HasValue && request.StartDate > request.EndDate)
            {
                return BadRequest(new { message = "Start date cannot be greater than end date" });
            }

            if (request.Tier1MaxDay.HasValue && request.FreeDays.HasValue && request.Tier1MaxDay <= request.FreeDays)
            {
                return BadRequest(new { message = "Tier 1 max day must be strictly greater than free days" });
            }

            if (request.Tier2MaxDay.HasValue && request.Tier1MaxDay.HasValue && request.Tier2MaxDay <= request.Tier1MaxDay)
            {
                return BadRequest(new { message = "Tier 2 max day must be strictly greater than tier 1 max day" });
            }

            await _dbHelper.ExecuteProcedureNonQueryAsync(
                "sp_put_contract",
                new
                {
                    p_contract_id = id,
                    p_contract_number = request.ContractNumber,
                    p_start_date = request.StartDate,
                    p_end_date = request.EndDate,
                    p_lolo_20ft_fee = request.Lolo20ftFee,
                    p_lolo_40ft_fee = request.Lolo40ftFee,
                    p_lolo_45ft_fee = request.Lolo45ftFee,
                    p_free_days = request.FreeDays,
                    p_tier1_max_day = request.Tier1MaxDay,
                    p_tier1_fee = request.Tier1Fee,
                    p_tier2_max_day = request.Tier2MaxDay,
                    p_tier2_fee = request.Tier2Fee,
                    p_tier3_fee = request.Tier3Fee,
                    p_reefer_power_fee = request.ReeferPowerFee,
                    p_status = request.Status
                }
            );

            return Ok(new { message = "Contract updated successfully" });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteContract(Guid id)
        {
            var hasLedger = await _dbHelper.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM inventory_ledger WHERE contract_id = @Id)",
                new { Id = id }
            );

            if (hasLedger)
            {
                return BadRequest(new { message = "Cannot delete contract because it exists in inventory ledger" });
            }

            var hasInvoices = await _dbHelper.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM invoices WHERE contract_id = @Id)",
                new { Id = id }
            );

            if (hasInvoices)
            {
                return BadRequest(new { message = "Cannot delete contract because it has associated invoices" });
            }

            await _dbHelper.ExecuteProcedureNonQueryAsync(
                "sp_delete_contract",
                new { p_contract_id = id }
            );

            return Ok(new { message = "Contract deactivated successfully" });
        }
    }
}