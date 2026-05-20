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
    public class Vehicles
    {
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public Vehicles(DBContext context, IConfiguration config)
        {
            _context = context;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        public async Task<(int total, List<Vehicle> items)> GetVehiclesAsync(int page, int limit, string? keyword, string? status)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.Vehicles.AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
            {
                query = query.Where(v => v.LicensePlate.Contains(keyword) || v.VehicleType.Contains(keyword));
            }

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(v => v.Status == status);
            }

            var total = await query.CountAsync();
            var items = await query
                .OrderByDescending(v => v.CreateAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            return (total, items);
        }

        public async Task<Vehicle> GetVehicleByIdAsync(int id)
        {
            var vehicle = await _context.Vehicles.FindAsync(id);
            if (vehicle == null)
            {
                throw new AppException("Không tìm thấy thông tin phương tiện.", System.Net.HttpStatusCode.NotFound);
            }
            return vehicle;
        }

        public async Task<Vehicle> CreateVehicleAsync(Vehicle vehicle)
        {
            vehicle.Status = "Active";
            vehicle.CreateAt = DateTime.UtcNow;

            _context.Vehicles.Add(vehicle);
            await _context.SaveChangesAsync();
            return vehicle;
        }

        public async Task UpdateVehicleAsync(int id, Vehicle updatedVehicle)
        {
            var vehicle = await _context.Vehicles.FindAsync(id);
            if (vehicle == null)
            {
                throw new AppException("Không tìm thấy thông tin phương tiện.", System.Net.HttpStatusCode.NotFound);
            }

            if (updatedVehicle.LicensePlate != null) vehicle.LicensePlate = updatedVehicle.LicensePlate;
            if (updatedVehicle.VehicleType != null) vehicle.VehicleType = updatedVehicle.VehicleType;
            if (updatedVehicle.IsInternal.HasValue) vehicle.IsInternal = updatedVehicle.IsInternal.Value;
            if (updatedVehicle.Status != null) vehicle.Status = updatedVehicle.Status;

            await _context.SaveChangesAsync();
        }

        public async Task DeleteVehicleAsync(int id)
        {
            var vehicle = await _context.Vehicles.FindAsync(id);
            if (vehicle == null)
            {
                throw new AppException("Không tìm thấy thông tin phương tiện.", System.Net.HttpStatusCode.NotFound);
            }

            // Logic sync from sp_delete_vehicle:
            bool hasJobs = await _context.JobOrders.AnyAsync(j => j.VehicleId == id);
            if (hasJobs)
            {
                throw new AppException("Không thể xóa phương tiện này vì đã được sử dụng trong các lệnh công việc.", System.Net.HttpStatusCode.BadRequest);
            }

            vehicle.Status = "Inactive";
            await _context.SaveChangesAsync();
        }
    }
}
