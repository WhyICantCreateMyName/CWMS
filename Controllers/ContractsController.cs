using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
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
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public ContractsController(DBContext context, IConfiguration config)
        {
            _context = context;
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

            var query = _context.Contracts.Include(c => c.Customer).AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
            {
                query = query.Where(c => c.ContractNumber.Contains(keyword) || c.Customer.CompanyName.Contains(keyword));
            }

            if (customerId.HasValue)
            {
                query = query.Where(c => c.CustomerId == customerId);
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
                c.ContractId,
                c.ContractNumber,
                c.StartDate,
                c.EndDate,
                c.Lolo20ftFee,
                Lolo40ftFee = c.Lolo40ft45ftFee,
                Lolo45ftFee = c.Lolo40ft45ftFee,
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
            var contract = await _context.Contracts.Include(c => c.Customer).FirstOrDefaultAsync(c => c.ContractId == id);

            if (contract == null) return NotFound(new { message = "Contract not found" });

            return Ok(new
            {
                contract.ContractId,
                contract.ContractNumber,
                contract.StartDate,
                contract.EndDate,
                contract.Lolo20ftFee,
                Lolo40ftFee = contract.Lolo40ft45ftFee,
                Lolo45ftFee = contract.Lolo40ft45ftFee,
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

            var customerExists = await _context.Customers.AnyAsync(c => c.CustomerId == request.CustomerId);

            if (!customerExists)
            {
                return BadRequest(new { message = "Customer not found" });
            }

            var contractExists = await _context.Contracts.AnyAsync(c => c.ContractNumber == request.ContractNumber);

            if (contractExists)
            {
                return BadRequest(new { message = "Contract number already exists" });
            }

            try
            {
                var contract = new Contract
                {
                    ContractId = Guid.NewGuid(),
                    CustomerId = request.CustomerId,
                    ContractNumber = request.ContractNumber,
                    StartDate = DateOnly.FromDateTime(request.StartDate),
                    EndDate = DateOnly.FromDateTime(request.EndDate),
                    Lolo20ftFee = request.Lolo20ftFee,
                    Lolo40ft45ftFee = Math.Max(request.Lolo40ftFee, request.Lolo45ftFee),
                    FreeDays = request.FreeDays,
                    Tier1MaxDay = request.Tier1MaxDay,
                    Tier1Fee = request.Tier1Fee,
                    Tier2MaxDay = request.Tier2MaxDay,
                    Tier2Fee = request.Tier2Fee,
                    Tier3Fee = request.Tier3Fee,
                    ReeferPowerFee = request.ReeferPowerFee,
                    Status = "Active",
                    CreateAt = DateTime.UtcNow
                };

                _context.Contracts.Add(contract);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Contract created successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateContract(Guid id, [FromBody] UpdateContractRequest request)
        {
            try
            {
                var contract = await _context.Contracts.FindAsync(id);

                if (contract == null)
                {
                    return NotFound(new { message = "Contract not found" });
                }

                if (!string.IsNullOrEmpty(request.ContractNumber))
                {
                    var numberConflict = await _context.Contracts.AnyAsync(c => c.ContractNumber == request.ContractNumber && c.ContractId != id);

                    if (numberConflict)
                    {
                        return BadRequest(new { message = "Contract number already exists" });
                    }
                    contract.ContractNumber = request.ContractNumber;
                }

                if (request.StartDate.HasValue) contract.StartDate = DateOnly.FromDateTime(request.StartDate.Value);
                if (request.EndDate.HasValue) contract.EndDate = DateOnly.FromDateTime(request.EndDate.Value);

                if (contract.StartDate > contract.EndDate)
                {
                    return BadRequest(new { message = "Start date cannot be greater than end date" });
                }

                if (request.Lolo20ftFee.HasValue) contract.Lolo20ftFee = request.Lolo20ftFee.Value;
                if (request.Lolo40ftFee > 0 || request.Lolo45ftFee > 0)
                {
                    contract.Lolo40ft45ftFee = Math.Max(request.Lolo40ftFee, request.Lolo45ftFee);
                }

                if (request.FreeDays.HasValue) contract.FreeDays = request.FreeDays.Value;
                if (request.Tier1MaxDay.HasValue) contract.Tier1MaxDay = request.Tier1MaxDay.Value;
                if (request.Tier1Fee.HasValue) contract.Tier1Fee = request.Tier1Fee.Value;
                if (request.Tier2MaxDay.HasValue) contract.Tier2MaxDay = request.Tier2MaxDay.Value;
                if (request.Tier2Fee.HasValue) contract.Tier2Fee = request.Tier2Fee.Value;
                if (request.Tier3Fee.HasValue) contract.Tier3Fee = request.Tier3Fee.Value;
                if (request.ReeferPowerFee.HasValue) contract.ReeferPowerFee = request.ReeferPowerFee.Value;
                if (request.Status != null) contract.Status = request.Status;

                await _context.SaveChangesAsync();

                return Ok(new { message = "Contract updated successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteContract(Guid id)
        {
            try
            {
                var contract = await _context.Contracts
                    .Include(c => c.InventoryLedgers)
                    .Include(c => c.Invoices)
                    .FirstOrDefaultAsync(c => c.ContractId == id);

                if (contract == null)
                {
                    return NotFound(new { message = "Contract not found" });
                }

                if (contract.InventoryLedgers.Any())
                {
                    return BadRequest(new { message = "Cannot delete contract because it exists in inventory ledger" });
                }

                if (contract.Invoices.Any())
                {
                    return BadRequest(new { message = "Cannot delete contract because it has associated invoices" });
                }

                contract.Status = "Deactivated";
                await _context.SaveChangesAsync();

                return Ok(new { message = "Contract deactivated successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}