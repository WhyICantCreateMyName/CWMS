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
    public class InventoryLedgers
    {
        private readonly DBContext _context;
        private readonly MongoDbService _mongoService;
        private readonly int _maxLimit;

        public InventoryLedgers(DBContext context, IConfiguration config, MongoDbService mongoService)
        {
            _context = context;
            _mongoService = mongoService;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        public async Task<(int total, List<InventoryLedger> items)> GetLedgersAsync(int page, int limit, string? isoCode, int? blockId, string? status)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.InventoryLedgers
                .Include(l => l.IsoCodeNavigation)
                .Include(l => l.Type)
                .Include(l => l.LedgerDetails)
                    .ThenInclude(d => d.Block)
                        .ThenInclude(b => b.Yard)
                .AsQueryable();

            if (!string.IsNullOrEmpty(isoCode))
            {
                query = query.Where(l => l.IsoCode.Contains(isoCode));
            }

            if (blockId.HasValue)
            {
                query = query.Where(l => l.LedgerDetails.Any(d => d.EndTime == null && d.BlockId == blockId));
            }

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(l => l.Status == status);
            }

            var total = await query.CountAsync();
            var items = await query
                .OrderByDescending(l => l.GateInTime)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            return (total, items);
        }

        public async Task<InventoryLedger> GetLedgerByIdAsync(Guid id)
        {
            var ledger = await _context.InventoryLedgers
                .Include(l => l.IsoCodeNavigation)
                .Include(l => l.Type)
                .Include(l => l.LedgerDetails)
                    .ThenInclude(d => d.Block)
                        .ThenInclude(b => b.Yard)
                .FirstOrDefaultAsync(l => l.LedgerId == id);

            if (ledger == null)
            {
                throw new AppException("Không tìm thấy thông tin lưu kho.", System.Net.HttpStatusCode.NotFound);
            }

            return ledger;
        }

        public async Task<InventoryLedger> CreateLedgerAsync(InventoryLedger ledger)
        {
            ledger.LedgerId = Guid.NewGuid();
            if (ledger.GateInTime == default)
            {
                ledger.GateInTime = DateTime.UtcNow;
            }

            var detail = new InventoryLedgerDetail
            {
                DetailId = Guid.NewGuid(),
                LedgerId = ledger.LedgerId,
                BlockId = ledger.BlockId,
                YardId = ledger.YardId,
                OccupiedPos = ledger.OccupiedPos,
                BlockedAround = ledger.BlockedAround,
                StartTime = ledger.GateInTime,
                Status = "ACTIVE",
                JobId = ledger.JobId
            };
            ledger.LedgerDetails.Add(detail);

            _context.InventoryLedgers.Add(ledger);
            await _context.SaveChangesAsync();
            return ledger;
        }

        public async Task UpdateLedgerAsync(Guid id, InventoryLedger updatedLedger)
        {
            var ledger = await _context.InventoryLedgers
                .Include(l => l.LedgerDetails)
                .FirstOrDefaultAsync(l => l.LedgerId == id);

            if (ledger == null)
            {
                throw new AppException("Không tìm thấy thông tin lưu kho.", System.Net.HttpStatusCode.NotFound);
            }

            var activeDetail = ledger.LedgerDetails?.FirstOrDefault(d => d.EndTime == null);
            if (activeDetail != null)
            {
                if (updatedLedger.BlockId > 0) activeDetail.BlockId = updatedLedger.BlockId;
                if (updatedLedger.YardId.HasValue) activeDetail.YardId = updatedLedger.YardId;
                if (updatedLedger.OccupiedPos != null) activeDetail.OccupiedPos = updatedLedger.OccupiedPos;
            }

            ledger.IsReefer = updatedLedger.IsReefer;
            if (updatedLedger.TypeId.HasValue) ledger.TypeId = updatedLedger.TypeId;
            if (updatedLedger.GateOutTime.HasValue) ledger.GateOutTime = updatedLedger.GateOutTime;
            if (updatedLedger.Status != null) ledger.Status = updatedLedger.Status;
            if (updatedLedger.CargoWeight > 0) ledger.CargoWeight = updatedLedger.CargoWeight;

            await _context.SaveChangesAsync();
        }

        public async Task DeleteLedgerAsync(Guid id)
        {
            var ledger = await _context.InventoryLedgers.FindAsync(id);
            if (ledger == null)
            {
                throw new AppException("Không tìm thấy thông tin lưu kho.", System.Net.HttpStatusCode.NotFound);
            }

            _context.InventoryLedgers.Remove(ledger);
            await _context.SaveChangesAsync();
        }

        public async Task<(List<SensorData> Data, long Total)> GetHistoryAsync(string isoCode, int page, int limit)
        {
            return await _mongoService.GetHistoryByContainerAsync(isoCode, page, limit);
        }
    }
}
