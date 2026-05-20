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
    public class Containers
    {
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public Containers(DBContext context, IConfiguration config)
        {
            _context = context;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        public async Task<(int total, List<Container> items)> GetContainersAsync(int page, int limit, string? keyword, string? state, string? status)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.Containers.AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
            {
                query = query.Where(c => c.IsoCode.Contains(keyword) || c.SizeType.Contains(keyword));
            }

            if (!string.IsNullOrEmpty(state))
            {
                query = query.Where(c => c.State == state);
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

        public async Task<Container> GetContainerByIdAsync(string isoCode)
        {
            var container = await _context.Containers.FindAsync(isoCode);
            if (container == null)
            {
                throw new AppException("Không tìm thấy thông tin Container.", System.Net.HttpStatusCode.NotFound);
            }
            return container;
        }

        public async Task<Container> CreateContainerAsync(Container container)
        {
            container.IsoCode = container.IsoCode.Trim().ToUpper();
            if (string.IsNullOrEmpty(container.State))
            {
                container.State = "Empty";
            }
            container.Status = "Active";

            _context.Containers.Add(container);
            await _context.SaveChangesAsync();
            return container;
        }

        public async Task UpdateContainerAsync(string isoCode, Container updatedContainer)
        {
            var container = await _context.Containers.FindAsync(isoCode);
            if (container == null)
            {
                throw new AppException("Không tìm thấy thông tin Container.", System.Net.HttpStatusCode.NotFound);
            }

            if (updatedContainer.SizeType != null) container.SizeType = updatedContainer.SizeType;
            if (updatedContainer.TareWeight > 0) container.TareWeight = updatedContainer.TareWeight;
            if (updatedContainer.MaxPayload > 0) container.MaxPayload = updatedContainer.MaxPayload;
            if (updatedContainer.State != null) container.State = updatedContainer.State;
            if (updatedContainer.Status != null) container.Status = updatedContainer.Status;

            await _context.SaveChangesAsync();
        }

        public async Task DeleteContainerAsync(string isoCode)
        {
            var container = await _context.Containers.FindAsync(isoCode);
            if (container == null)
            {
                throw new AppException("Không tìm thấy thông tin Container.", System.Net.HttpStatusCode.NotFound);
            }

            bool inLedger = await _context.InventoryLedgers.AnyAsync(il => il.IsoCode == isoCode);
            if (inLedger)
            {
                throw new AppException("Không thể xóa Container này vì đang nằm trong sổ lưu kho.", System.Net.HttpStatusCode.BadRequest);
            }

            bool inJobs = await _context.JobOrders.AnyAsync(j => j.IsoCode == isoCode);
            if (inJobs)
            {
                throw new AppException("Không thể xóa Container này vì đang được sử dụng trong các lệnh công việc.", System.Net.HttpStatusCode.BadRequest);
            }

            container.Status = "Inactive";
            await _context.SaveChangesAsync();
        }
    }
}
