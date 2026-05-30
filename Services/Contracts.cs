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
    public class Contracts
    {
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public Contracts(DBContext context, IConfiguration config)
        {
            _context = context;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        public async Task<(int total, List<Contract> items)> GetContractsAsync(int page, int limit, string? keyword, Guid? customerId, string? status)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.Contracts.Include(c => c.Customer).AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
            {
                query = query.Where(c =>
                    EF.Functions.ILike(EF.Functions.Unaccent(c.ContractNumber), "%" + EF.Functions.Unaccent(keyword) + "%") ||
                    EF.Functions.ILike(EF.Functions.Unaccent(c.Customer.CompanyName), "%" + EF.Functions.Unaccent(keyword) + "%")
                );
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

            return (total, items);
        }

        public async Task<Contract> GetContractByIdAsync(Guid id)
        {
            var contract = await _context.Contracts.Include(c => c.Customer).FirstOrDefaultAsync(c => c.ContractId == id);
            if (contract == null)
            {
                throw new AppException("Không tìm thấy hợp đồng.", System.Net.HttpStatusCode.NotFound);
            }
            return contract;
        }

        public async Task<Contract> CreateContractAsync(Contract contract, decimal requestLolo40ft, decimal requestLolo45ft)
        {
            if (contract.StartDate > contract.EndDate)
            {
                throw new AppException("Ngày bắt đầu không thể lớn hơn ngày kết thúc.", System.Net.HttpStatusCode.BadRequest);
            }

            if (contract.Tier1MaxDay <= contract.FreeDays)
            {
                throw new AppException("Số ngày tối đa bậc 1 phải lớn hơn số ngày miễn phí.", System.Net.HttpStatusCode.BadRequest);
            }

            if (contract.Tier2MaxDay <= contract.Tier1MaxDay)
            {
                throw new AppException("Số ngày tối đa bậc 2 phải lớn hơn số ngày tối đa bậc 1.", System.Net.HttpStatusCode.BadRequest);
            }

            var customerExists = await _context.Customers.AnyAsync(c => c.CustomerId == contract.CustomerId);
            if (!customerExists)
            {
                throw new AppException("Không tìm thấy khách hàng.", System.Net.HttpStatusCode.NotFound);
            }

            var contractExists = await _context.Contracts.AnyAsync(c => c.ContractNumber == contract.ContractNumber);
            if (contractExists)
            {
                throw new AppException("Mã hợp đồng đã tồn tại.", System.Net.HttpStatusCode.BadRequest);
            }

            contract.ContractId = Guid.NewGuid();
            contract.Lolo40ft45ftFee = Math.Max(requestLolo40ft, requestLolo45ft);
            contract.Status = "Active";
            contract.CreateAt = DateTime.UtcNow;

            _context.Contracts.Add(contract);
            await _context.SaveChangesAsync();
            return contract;
        }

        public async Task UpdateContractAsync(Guid id, Contract updatedContract, decimal requestLolo40ft, decimal requestLolo45ft)
        {
            var contract = await _context.Contracts.FindAsync(id);
            if (contract == null)
            {
                throw new AppException("Không tìm thấy hợp đồng.", System.Net.HttpStatusCode.NotFound);
            }

            if (!string.IsNullOrEmpty(updatedContract.ContractNumber))
            {
                var numberConflict = await _context.Contracts.AnyAsync(c => c.ContractNumber == updatedContract.ContractNumber && c.ContractId != id);
                if (numberConflict)
                {
                    throw new AppException("Mã hợp đồng đã tồn tại.", System.Net.HttpStatusCode.BadRequest);
                }
                contract.ContractNumber = updatedContract.ContractNumber;
            }

            if (updatedContract.StartDate != DateOnly.MinValue) contract.StartDate = updatedContract.StartDate;
            if (updatedContract.EndDate != DateOnly.MinValue) contract.EndDate = updatedContract.EndDate;

            if (contract.StartDate > contract.EndDate)
            {
                throw new AppException("Ngày bắt đầu không thể lớn hơn ngày kết thúc.", System.Net.HttpStatusCode.BadRequest);
            }

            if (updatedContract.Lolo20ftFee > 0) contract.Lolo20ftFee = updatedContract.Lolo20ftFee;
            if (requestLolo40ft > 0 || requestLolo45ft > 0)
            {
                contract.Lolo40ft45ftFee = Math.Max(requestLolo40ft, requestLolo45ft);
            }

            if (updatedContract.FreeDays >= 0) contract.FreeDays = updatedContract.FreeDays;
            if (updatedContract.Tier1MaxDay > 0) contract.Tier1MaxDay = updatedContract.Tier1MaxDay;
            if (updatedContract.Tier1Fee >= 0) contract.Tier1Fee = updatedContract.Tier1Fee;
            if (updatedContract.Tier2MaxDay > 0) contract.Tier2MaxDay = updatedContract.Tier2MaxDay;
            if (updatedContract.Tier2Fee >= 0) contract.Tier2Fee = updatedContract.Tier2Fee;
            if (updatedContract.Tier3Fee >= 0) contract.Tier3Fee = updatedContract.Tier3Fee;
            if (updatedContract.ReeferPowerFee >= 0) contract.ReeferPowerFee = updatedContract.ReeferPowerFee;
            if (updatedContract.InternalTransportFee >= 0) contract.InternalTransportFee = updatedContract.InternalTransportFee;
            if (updatedContract.Status != null) contract.Status = updatedContract.Status;

            await _context.SaveChangesAsync();
        }

        public async Task DeleteContractAsync(Guid id)
        {
            var contract = await _context.Contracts
                .Include(c => c.InventoryLedgers)
                .Include(c => c.Invoices)
                .FirstOrDefaultAsync(c => c.ContractId == id);

            if (contract == null)
            {
                throw new AppException("Không tìm thấy hợp đồng.", System.Net.HttpStatusCode.NotFound);
            }

            if (contract.InventoryLedgers.Any())
            {
                throw new AppException("Không thể xóa hợp đồng này vì đang được sử dụng trong sổ lưu kho.", System.Net.HttpStatusCode.BadRequest);
            }

            if (contract.Invoices.Any())
            {
                throw new AppException("Không thể xóa hợp đồng này vì đã có hóa đơn liên kết.", System.Net.HttpStatusCode.BadRequest);
            }

            contract.Status = "Deactivated";
            await _context.SaveChangesAsync();
        }
    }
}
