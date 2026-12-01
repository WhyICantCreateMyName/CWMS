using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using CWMS_API.Models;
using CWMS_API.Utils;

namespace CWMS_API.Services
{
    public class Customers
    {
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public Customers(DBContext context, IConfiguration config)
        {
            _context = context;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        public async Task<(int total, List<Customer> items)> GetCustomersAsync(int page, int limit, string? keyword, string? status)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.Customers.AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
                query = query.Where(c =>
                    EF.Functions.ILike(EF.Functions.Unaccent(c.CompanyName), "%" + EF.Functions.Unaccent(keyword) + "%") ||
                    EF.Functions.ILike(EF.Functions.Unaccent(c.TaxCode), "%" + EF.Functions.Unaccent(keyword) + "%")
                );

            if (!string.IsNullOrEmpty(status))
                query = query.Where(c => c.Status == status);

            var total = await query.CountAsync();
            var items = await query
                .OrderBy(c => c.CompanyName)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            return (total, items);
        }

        public async Task<Customer> GetCustomerByIdAsync(Guid id)
        {
            var customer = await _context.Customers.FindAsync(id);
            if (customer == null)
            {
                throw new AppException("Không tìm thấy thông tin khách hàng.", System.Net.HttpStatusCode.NotFound);
            }
            return customer;
        }

        public async Task<Customer> CreateCustomerAsync(Customer customer)
        {
            if (!string.IsNullOrEmpty(customer.Email) && !ValidationUtils.IsValidEmail(customer.Email))
            {
                throw new AppException("Định dạng Email không hợp lệ.", System.Net.HttpStatusCode.BadRequest, "email");
            }

            customer.CustomerId = Guid.NewGuid();
            customer.Status = "Active";

            _context.Customers.Add(customer);
            await _context.SaveChangesAsync();
            return customer;
        }

        public async Task UpdateCustomerAsync(Guid id, Customer updatedCustomer)
        {
            var customer = await _context.Customers.FindAsync(id);
            if (customer == null)
            {
                throw new AppException("Không tìm thấy thông tin khách hàng.", System.Net.HttpStatusCode.NotFound);
            }

            if (updatedCustomer.CompanyName != null) customer.CompanyName = updatedCustomer.CompanyName;
            if (updatedCustomer.TaxCode != null) customer.TaxCode = updatedCustomer.TaxCode;
            if (updatedCustomer.Email != null)
            {
                if (!string.IsNullOrEmpty(updatedCustomer.Email) && !ValidationUtils.IsValidEmail(updatedCustomer.Email))
                {
                    throw new AppException("Định dạng Email không hợp lệ.", System.Net.HttpStatusCode.BadRequest, "email");
                }
                customer.Email = updatedCustomer.Email;
            }
            if (updatedCustomer.Phone != null) customer.Phone = updatedCustomer.Phone;
            if (updatedCustomer.Status != null) customer.Status = updatedCustomer.Status;

            await _context.SaveChangesAsync();
        }

        public async Task DeleteCustomerAsync(Guid id)
        {
            var customer = await _context.Customers.FindAsync(id);
            if (customer == null)
            {
                throw new AppException("Không tìm thấy thông tin khách hàng.", System.Net.HttpStatusCode.NotFound);
            }

            // Logic sync from sp_delete_customer:
            bool hasContracts = await _context.Contracts.AnyAsync(c => c.CustomerId == id);
            if (hasContracts)
            {
                throw new AppException("Không thể xóa khách hàng này vì vẫn còn hợp đồng liên quan.", System.Net.HttpStatusCode.BadRequest);
            }

            bool hasInvoices = await _context.Invoices.AnyAsync(i => i.Contract.CustomerId == id);
            if (hasInvoices)
            {
                throw new AppException("Không thể xóa khách hàng này vì vẫn còn hóa đơn liên quan.", System.Net.HttpStatusCode.BadRequest);
            }

            customer.Status = "Inactive";
            await _context.SaveChangesAsync();
        }
    }
}
