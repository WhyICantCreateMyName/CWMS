using CWMS_API.Models;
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
        private readonly DbHelper _dbHelper;
        private readonly int _maxLimit;

        public CustomersController(DbHelper dbHelper, IConfiguration config)
        {
            _dbHelper = dbHelper;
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

            var items = await _dbHelper.QueryAsync<Customer>(
                "SELECT * FROM fn_get_customers(@p_page, @p_limit, @p_keyword, @p_status)",
                new { p_page = page, p_limit = limit, p_keyword = keyword, p_status = status }
            );

            var total = items.FirstOrDefault()?.TotalCount ?? 0;

            var formattedItems = items.Select(c => new
            {
                c.CustomerId,
                c.Email,
                c.Phone,
                c.CompanyName,
                c.TaxCode,
                c.Status
            });

            return Ok(new { total, page, limit, data = formattedItems });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetCustomerById(Guid id)
        {
            var customer = await _dbHelper.QueryFirstOrDefaultAsync<Customer>(
                "SELECT * FROM fn_get_customer(@p_customer_id)",
                new { p_customer_id = id }
            );

            if (customer == null) return NotFound(new { message = "Customer not found" });

            return Ok(new
            {
                customer.CustomerId,
                customer.Email,
                customer.Phone,
                customer.CompanyName,
                customer.TaxCode,
                customer.Status
            });
        }

        [HttpPost]
        public async Task<IActionResult> CreateCustomer([FromBody] CreateCustomerRequest request)
        {
            Console.WriteLine("Creating customer...");
            Console.WriteLine($"Email: {request.Email}");
            Console.WriteLine($"Phone: {request.Phone}");
            Console.WriteLine($"CompanyName: {request.CompanyName}");
            Console.WriteLine($"TaxCode: {request.TaxCode}");

            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_post_customer",
                    new
                    {
                        p_email = request.Email,
                        p_phone = request.Phone,
                        p_company_name = request.CompanyName,
                        p_tax_code = request.TaxCode
                    }
                );

                return Ok(new { message = "Customer created successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCustomer(Guid id, [FromBody] UpdateCustomerRequest request)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_put_customer",
                    new
                    {
                        p_customer_id = id,
                        p_email = request.Email,
                        p_phone = request.Phone,
                        p_company_name = request.CompanyName,
                        p_tax_code = request.TaxCode,
                        p_status = request.Status
                    }
                );

                return Ok(new { message = "Customer updated successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCustomer(Guid id)
        {
            try
            {
                await _dbHelper.ExecuteProcedureNonQueryAsync(
                    "sp_delete_customer",
                    new { p_customer_id = id }
                );

                return Ok(new { message = "Customer deactivated successfully" });
            }
            catch (PostgresException ex)
            {
                return BadRequest(new { message = ex.MessageText });
            }
        }
    }
}