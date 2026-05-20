using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Npgsql;
using Dapper;
using System.Text.Json;
using CWMS_API.Models;
using CWMS_API.Utils;

namespace CWMS_API.Services
{
    public class Blocks
    {
        private readonly DBContext _context;
        private readonly YardPlanningService _planningService;
        private readonly int _maxLimit;

        public Blocks(DBContext context, IConfiguration config, YardPlanningService planningService)
        {
            _context = context;
            _planningService = planningService;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        public async Task<List<Block>> GetBlocksAsync(int yardId)
        {
            return await _context.Blocks
                .Where(b => b.YardId == yardId)
                .ToListAsync();
        }

        public async Task<List<BlockException>> GetBlockExceptionsAsync(List<int> blockIds)
        {
            return await _context.BlockExceptions
                .Where(e => blockIds.Contains(e.BlockId))
                .ToListAsync();
        }

        public async Task<Block> GetBlockByIdAsync(int id)
        {
            var block = await _context.Blocks.FindAsync(id);
            if (block == null)
            {
                throw new AppException("Không tìm thấy thông tin block.", System.Net.HttpStatusCode.NotFound);
            }
            return block;
        }

        public async Task<List<BlockException>> GetBlockExceptionsForBlockAsync(int blockId)
        {
            return await _context.BlockExceptions
                .Where(e => e.BlockId == blockId)
                .ToListAsync();
        }

        public async Task<int[][][]> GetBlockOccupancyAsync(int id)
        {
            var block = await _context.Blocks.FindAsync(id);
            if (block == null)
            {
                throw new AppException("Không tìm thấy thông tin block.", System.Net.HttpStatusCode.NotFound);
            }

            var ledgers = await _context.InventoryLedgers
                .Where(l => l.BlockId == id && l.Status == "Stored")
                .Select(l => l.OccupiedPos)
                .ToListAsync();

            var jobs = await _context.JobOrders
                .Where(j => j.BlockId == id && (j.Status == "Pending" || j.Status == "InProgress"))
                .Select(j => j.OccupiedPos)
                .ToListAsync();

            var occupancy = new int[block.MaxBays + 1][][];
            for (int b = 0; b <= block.MaxBays; b++)
            {
                occupancy[b] = new int[block.MaxRows + 1][];
                for (int r = 0; r <= block.MaxRows; r++)
                {
                    occupancy[b][r] = new int[block.MaxTiers + 1];
                }
            }

            foreach (var posJson in ledgers)
            {
                if (string.IsNullOrEmpty(posJson)) continue;
                try
                {
                    var pos = JsonSerializer.Deserialize<Dictionary<string, int>>(posJson, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                    if (pos != null)
                    {
                        int bay = pos.ContainsKey("Bay") ? pos["Bay"] : (pos.ContainsKey("bay") ? pos["bay"] : 0);
                        int row = pos.ContainsKey("Row") ? pos["Row"] : (pos.ContainsKey("row") ? pos["row"] : 0);
                        int tier = pos.ContainsKey("Tier") ? pos["Tier"] : (pos.ContainsKey("tier") ? pos["tier"] : 0);

                        if (bay > 0 && bay <= block.MaxBays && row > 0 && row <= block.MaxRows && tier > 0 && tier <= block.MaxTiers)
                            occupancy[bay][row][tier] = 1;
                    }
                }
                catch { }
            }

            foreach (var posJson in jobs)
            {
                if (string.IsNullOrEmpty(posJson)) continue;
                try
                {
                    var pos = JsonSerializer.Deserialize<Dictionary<string, int>>(posJson, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                    if (pos != null)
                    {
                        int bay = pos.ContainsKey("Bay") ? pos["Bay"] : (pos.ContainsKey("bay") ? pos["bay"] : 0);
                        int row = pos.ContainsKey("Row") ? pos["Row"] : (pos.ContainsKey("row") ? pos["row"] : 0);
                        int tier = pos.ContainsKey("Tier") ? pos["Tier"] : (pos.ContainsKey("tier") ? pos["tier"] : 0);

                        if (bay > 0 && bay <= block.MaxBays && row > 0 && row <= block.MaxRows && tier > 0 && tier <= block.MaxTiers)
                            occupancy[bay][row][tier] = 2;
                    }
                }
                catch { }
            }

            return occupancy;
        }

        public async Task<Block> CreateBlockAsync(Block block, List<BlockException>? blockExceptions)
        {
            block.Status = "Active";
            _context.Blocks.Add(block);
            await _context.SaveChangesAsync();

            if (blockExceptions != null && blockExceptions.Any())
            {
                foreach (var e in blockExceptions)
                {
                    await _context.Database.ExecuteSqlInterpolatedAsync($@"
                        INSERT INTO block_exceptions 
                        (block_id, from_bay, to_bay, from_row, to_row, from_tier, to_tier, weight_limit_override, type) 
                        VALUES 
                        ({block.BlockId}, {e.FromBay}, {e.ToBay}, {e.FromRow}, {e.ToRow}, {e.FromTier}, {e.ToTier}, {e.WeightLimitOverride}, {e.Type})");
                }
            }

            return block;
        }

        public async Task UpdateBlockAsync(int id, Block updatedBlock, List<BlockException>? blockExceptions)
        {
            var block = await _context.Blocks.FindAsync(id);
            if (block == null)
            {
                throw new AppException("Không tìm thấy thông tin block.", System.Net.HttpStatusCode.NotFound);
            }

            if (updatedBlock.BlockName != null) block.BlockName = updatedBlock.BlockName;
            if (updatedBlock.DefaultStackWeightLimit > 0) block.DefaultStackWeightLimit = updatedBlock.DefaultStackWeightLimit;
            if (updatedBlock.MaxBays > 0) block.MaxBays = updatedBlock.MaxBays;
            if (updatedBlock.MaxRows > 0) block.MaxRows = updatedBlock.MaxRows;
            if (updatedBlock.MaxTiers > 0) block.MaxTiers = updatedBlock.MaxTiers;
            if (updatedBlock.Position != null) block.Position = updatedBlock.Position;
            block.PreferredSizeTeu = updatedBlock.PreferredSizeTeu;
            if (updatedBlock.Status != null) block.Status = updatedBlock.Status;

            if (blockExceptions != null)
            {
                await _context.Database.ExecuteSqlInterpolatedAsync($"DELETE FROM block_exceptions WHERE block_id = {id}");

                foreach (var e in blockExceptions)
                {
                    await _context.Database.ExecuteSqlInterpolatedAsync($@"
                        INSERT INTO block_exceptions 
                        (block_id, from_bay, to_bay, from_row, to_row, from_tier, to_tier, weight_limit_override, type) 
                        VALUES 
                        ({id}, {e.FromBay}, {e.ToBay}, {e.FromRow}, {e.ToRow}, {e.FromTier}, {e.ToTier}, {e.WeightLimitOverride}, {e.Type})");
                }
            }

            await _context.SaveChangesAsync();
        }

        public async Task DeleteBlockAsync(int id)
        {
            var block = await _context.Blocks.FindAsync(id);
            if (block == null)
            {
                throw new AppException("Không tìm thấy thông tin block.", System.Net.HttpStatusCode.NotFound);
            }

            block.Status = "Deactivated";
            await _context.SaveChangesAsync();
        }

        public async Task<List<BlockOccupancy>> GetBlockStatisticsAsync(int yardId)
        {
            using var connection = _context.Database.GetDbConnection();
            var rawItems = await connection.QueryAsync<BlockOccupancyRaw>(
                "SELECT * FROM fn_get_blocks_occupancy(@p_yard_id)",
                new { p_yard_id = yardId }
            );

            var result = rawItems.Select(raw =>
            {
                var disabledZones = string.IsNullOrEmpty(raw.DisabledExceptions) || raw.DisabledExceptions == "[]"
                    ? Array.Empty<DisabledZone>()
                    : JsonSerializer.Deserialize<DisabledZone[]>(raw.DisabledExceptions,
                        new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
                      ?? Array.Empty<DisabledZone>();

                var disabledSlots = disabledZones.Sum(z => (long)z.SlotCount);
                long totalSlots = (long)raw.MaxBays * raw.MaxRows * raw.MaxTiers;
                long availableSlots = Math.Max(totalSlots - disabledSlots, 0);
                long capacityTeu = availableSlots;

                var containerCounts = string.IsNullOrEmpty(raw.ContainerCounts) || raw.ContainerCounts == "[]"
                    ? Array.Empty<ContainerCountBySize>()
                    : JsonSerializer.Deserialize<ContainerCountBySize[]>(raw.ContainerCounts,
                        new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
                      ?? Array.Empty<ContainerCountBySize>();

                long occupiedTeu = containerCounts.Sum(c =>
                    c.Count * GetTeuFactor(c.SizeType)
                );

                var occupancyRate = capacityTeu > 0
                    ? Math.Round((decimal)occupiedTeu / capacityTeu * 100, 2)
                    : 0m;

                return new BlockOccupancy
                {
                    BlockId = raw.BlockId,
                    BlockName = raw.BlockName,
                    YardId = raw.YardId,
                    Status = raw.Status,
                    MaxBays = raw.MaxBays,
                    MaxRows = raw.MaxRows,
                    MaxTiers = raw.MaxTiers,
                    TotalSlots = availableSlots,
                    CapacityTeu = capacityTeu,
                    OccupiedTeu = occupiedTeu,
                    OccupancyRate = occupancyRate,
                    ContainerCounts = containerCounts.ToList(),
                };
            }).ToList();

            return result;
        }

        private static int GetTeuFactor(string sizeType)
        {
            if (string.IsNullOrWhiteSpace(sizeType)) return 1;
            return char.ToUpperInvariant(sizeType[0]) == '2' ? 1 : 2;
        }

        public async Task<object?> SuggestSlotAsync(string isoCode, decimal cargoWeight, int yardId, bool isReefer)
        {
            return await _planningService.GetOptimalSlot(isoCode, cargoWeight, yardId, isReefer);
        }
    }
}
