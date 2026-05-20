using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
using CWMS_API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using CWMS_API.Services;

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
        private readonly Customers _customersService;

        public CustomersController(Customers customersService)
        {
            _customersService = customersService;
        }

        [HttpGet]
        public async Task<IActionResult> GetCustomers(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? keyword = null,
            [FromQuery] string? status = null)
        {
            var (total, items) = await _customersService.GetCustomersAsync(page, limit, keyword, status);

            return Ok(new { total, page, limit, data = items });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetCustomerById(Guid id)
        {
            var customer = await _customersService.GetCustomerByIdAsync(id);

            return Ok(customer);
        }

        [HttpPost]
        public async Task<IActionResult> CreateCustomer([FromBody] CreateCustomerRequest request)
        {
            try
            {
                var customer = new Customer
                {
                    CompanyName = request.CompanyName,
                    TaxCode = request.TaxCode,
                    Email = request.Email,
                    Phone = request.Phone
                };

                await _customersService.CreateCustomerAsync(customer);

                return Ok(new { message = "Thêm mới khách hàng thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi thêm mới khách hàng: " + ex.Message);
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCustomer(Guid id, [FromBody] UpdateCustomerRequest request)
        {
            try
            {
                var customer = new Customer
                {
                    CompanyName = request.CompanyName,
                    TaxCode = request.TaxCode,
                    Email = request.Email,
                    Phone = request.Phone,
                    Status = request.Status
                };

                await _customersService.UpdateCustomerAsync(id, customer);

                return Ok(new { message = "Cập nhật thông tin khách hàng thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi cập nhật khách hàng: " + ex.Message);
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCustomer(Guid id)
        {
            try
            {
                await _customersService.DeleteCustomerAsync(id);

                return Ok(new { message = "Xóa khách hàng thành công" });
            }
            catch (Exception ex)
            {
                throw new AppException("Lỗi khi xóa khách hàng: " + ex.Message);
            }
        }
    }
}