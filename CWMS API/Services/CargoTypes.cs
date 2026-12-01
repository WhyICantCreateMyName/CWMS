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
    public class CargoTypes
    {
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public CargoTypes(DBContext context, IConfiguration config)
        {
            _context = context;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        public async Task<(int total, List<CargoType> items)> GetCargoTypesAsync(int page, int limit, string? keyword, string? status)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.CargoTypes.AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
                query = query.Where(t => EF.Functions.ILike(EF.Functions.Unaccent(t.Type), "%" + EF.Functions.Unaccent(keyword) + "%"));

            if (!string.IsNullOrEmpty(status))
                query = query.Where(t => t.Status == status);

            var total = await query.CountAsync();
            var items = await query
                .OrderBy(t => t.TypeId)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            return (total, items);
        }

        public async Task<CargoType> GetCargoTypeByIdAsync(short id)
        {
            var type = await _context.CargoTypes.FindAsync(id);
            if (type == null)
            {
                throw new AppException("Không tìm thấy thông tin loại hàng hóa.", System.Net.HttpStatusCode.NotFound);
            }
            return type;
        }

        public async Task<CargoType> CreateCargoTypeAsync(CargoType cargoType)
        {
            cargoType.Status = "Active";
            cargoType.CreateAt = DateTime.UtcNow;

            _context.CargoTypes.Add(cargoType);
            await _context.SaveChangesAsync();
            return cargoType;
        }

        public async Task UpdateCargoTypeAsync(short id, CargoType updatedCargoType)
        {
            var cargoType = await _context.CargoTypes.FindAsync(id);
            if (cargoType == null)
            {
                throw new AppException("Không tìm thấy thông tin loại hàng hóa.", System.Net.HttpStatusCode.NotFound);
            }

            if (updatedCargoType.Type != null) cargoType.Type = updatedCargoType.Type;
            if (updatedCargoType.Status != null) cargoType.Status = updatedCargoType.Status;
            if (updatedCargoType.MinTemperature.HasValue) cargoType.MinTemperature = updatedCargoType.MinTemperature;
            if (updatedCargoType.MaxTemperature.HasValue) cargoType.MaxTemperature = updatedCargoType.MaxTemperature;
            if (updatedCargoType.MinHumidity.HasValue) cargoType.MinHumidity = updatedCargoType.MinHumidity;
            if (updatedCargoType.MaxHumidity.HasValue) cargoType.MaxHumidity = updatedCargoType.MaxHumidity;

            await _context.SaveChangesAsync();
        }

        public async Task<bool> DeleteCargoTypeAsync(short id)
        {
            var cargoType = await _context.CargoTypes.FindAsync(id);
            if (cargoType == null)
            {
                throw new AppException("Không tìm thấy thông tin loại hàng hóa.", System.Net.HttpStatusCode.NotFound);
            }

            bool olderThan1Day = cargoType.CreateAt <= DateTime.UtcNow.AddDays(-1);

            if (olderThan1Day)
            {
                cargoType.Status = "Inactive";
            }
            else
            {
                _context.CargoTypes.Remove(cargoType);
            }

            await _context.SaveChangesAsync();
            return olderThan1Day;
        }
    }
}
