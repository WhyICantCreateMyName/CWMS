using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace CWMS_API.Controllers
{
    public class CreateCustomerRequest
    {
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string CompanyName { get; set; } = string.Empty;
        public string? TaxCode { get; set; }
    }

    public class UpdateCustomerRequest
    {
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? CompanyName { get; set; }
        public string? TaxCode { get; set; }
        public string? Status { get; set; }
    }

    [Route("customer")]
    [ApiController]
    [Authorize(Roles = "Admin,Dispatcher")]
    public class CustomersController : ControllerBase
    {
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public CustomersController(DBContext context, IConfiguration config)
        {
            _context = context;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        [HttpGet]
        public async Task<IActionResult> GetCustomers(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? status = null)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.Customers.AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
                query = query.Where(c => c.CompanyName.Contains(keyword) || c.TaxCode.Contains(keyword));

            if (!string.IsNullOrEmpty(status))
                query = query.Where(c => c.Status == status);

            var total = await query.CountAsync();
            var items = await query
                .OrderBy(c => c.CompanyName)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            return Ok(new { total, page, limit, data = items });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetCustomerById(Guid id)
        {
            var customer = await _context.Customers.FindAsync(id);

            if (customer == null) return NotFound(new { message = "Customer not found" });

            return Ok(customer);
        }

        [HttpPost]
        public async Task<IActionResult> CreateCustomer([FromBody] CreateCustomerRequest request)
        {
            try
            {
                var customer = new Customer
                {
                    CustomerId = Guid.NewGuid(),
                    CompanyName = request.CompanyName,
                    TaxCode = request.TaxCode,
                    Email = request.Email,
                    Phone = request.Phone,
                    Status = "Active"
                };

                _context.Customers.Add(customer);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Customer created successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCustomer(Guid id, [FromBody] UpdateCustomerRequest request)
        {
            try
            {
                var customer = await _context.Customers.FindAsync(id);
                if (customer == null) return NotFound(new { message = "Customer not found" });

                if (request.CompanyName != null) customer.CompanyName = request.CompanyName;
                if (request.TaxCode != null) customer.TaxCode = request.TaxCode;
                if (request.Email != null) customer.Email = request.Email;
                if (request.Phone != null) customer.Phone = request.Phone;
                if (request.Status != null) customer.Status = request.Status;

                await _context.SaveChangesAsync();

                return Ok(new { message = "Customer updated successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCustomer(Guid id)
        {
            try
            {
                var customer = await _context.Customers.FindAsync(id);
                if (customer == null) return NotFound(new { message = "Customer not found" });

                // Logic sync from sp_delete_customer:
                bool hasContracts = await _context.Contracts.AnyAsync(c => c.CustomerId == id);
                if (hasContracts)
                {
                    return BadRequest(new { message = "Cannot delete customer because they have existing contracts" });
                }

                bool hasInvoices = await _context.Invoices.AnyAsync(i => i.CustomerId == id);
                if (hasInvoices)
                {
                    return BadRequest(new { message = "Cannot delete customer because they have existing invoices" });
                }

                customer.Status = "Inactive";
                await _context.SaveChangesAsync();

                return Ok(new { message = "Customer deactivated (Inactive) successfully" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}