using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.AspNetCore.Http;
using CWMS_API.Models;
using CWMS_API.Utils;

namespace CWMS_API.Services
{
    public class Yards
    {
        private readonly DBContext _context;
        private readonly int _maxLimit;

        public Yards(DBContext context, IConfiguration config)
        {
            _context = context;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        public async Task<(int total, List<Yard> items)> GetYardsAsync(string? keyword, string? status)
        {
            var query = _context.Yards.AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
            {
                query = query.Where(y =>
                    EF.Functions.ILike(EF.Functions.Unaccent(y.YardName), "%" + EF.Functions.Unaccent(keyword) + "%") ||
                    (y.Address != null && EF.Functions.ILike(EF.Functions.Unaccent(y.Address), "%" + EF.Functions.Unaccent(keyword) + "%"))
                );
            }

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(y => y.Status == status);
            }

            var total = await query.CountAsync();
            var items = await query
                .OrderBy(y => y.YardName)
                .ToListAsync();

            return (total, items);
        }

        public async Task<Yard> GetYardByIdAsync(int id)
        {
            var yard = await _context.Yards.FindAsync(id);
            if (yard == null)
            {
                throw new AppException("Không tìm thấy thông tin bãi.", System.Net.HttpStatusCode.NotFound);
            }
            return yard;
        }

        public async Task<Yard> CreateYardAsync(Yard yard, IFormFile? mapFile)
        {
            if (mapFile != null)
            {
                yard.Relative2dMapUrl = await FileHelper.SaveFileAsync(mapFile, "2D Yard Map", useRandomName: true);
            }

            yard.Status = "Active";
            _context.Yards.Add(yard);
            await _context.SaveChangesAsync();
            return yard;
        }

        public async Task UpdateYardAsync(int id, Yard updatedYard, IFormFile? mapFile)
        {
            var yard = await _context.Yards.FindAsync(id);
            if (yard == null)
            {
                throw new AppException("Không tìm thấy thông tin bãi.", System.Net.HttpStatusCode.NotFound);
            }

            if (mapFile != null)
            {
                if (!string.IsNullOrEmpty(yard.Relative2dMapUrl))
                {
                    FileHelper.DeleteFileAsync("2D Yard Map", yard.Relative2dMapUrl);
                }
                yard.Relative2dMapUrl = await FileHelper.SaveFileAsync(mapFile, "2D Yard Map", useRandomName: true);
            }

            if (updatedYard.YardName != null) yard.YardName = updatedYard.YardName;
            if (updatedYard.Address != null) yard.Address = updatedYard.Address;
            if (updatedYard.Status != null) yard.Status = updatedYard.Status;
            if (updatedYard.Latitude.HasValue) yard.Latitude = updatedYard.Latitude.Value;
            if (updatedYard.Longitude.HasValue) yard.Longitude = updatedYard.Longitude.Value;

            await _context.SaveChangesAsync();
        }

        public async Task DeleteYardAsync(int id)
        {
            var yard = await _context.Yards.FindAsync(id);
            if (yard == null)
            {
                throw new AppException("Không tìm thấy thông tin bãi.", System.Net.HttpStatusCode.NotFound);
            }

            bool hasBlocks = await _context.Blocks.AnyAsync(b => b.YardId == id);
            if (hasBlocks)
            {
                throw new AppException("Không thể xóa bãi này vì vẫn còn block bên trong.", System.Net.HttpStatusCode.BadRequest);
            }

            yard.Status = "Inactive";
            await _context.SaveChangesAsync();
        }
    }
}
