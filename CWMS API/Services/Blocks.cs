using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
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
                .Where(l => l.LedgerDetails.Any(d => d.EndTime == null && d.BlockId == id) && l.Status == "Stored")
                .Select(l => l.LedgerDetails.FirstOrDefault(d => d.EndTime == null).OccupiedPos)
                .ToListAsync();

            var jobs = await _context.JobOrders
                .Where(j => j.BlockId == id && ((j.JobProgresses.OrderByDescending(p => p.CompletedAt).Select(p => p.Status).FirstOrDefault() ?? "PENDING") == "PENDING" || (j.JobProgresses.OrderByDescending(p => p.CompletedAt).Select(p => p.Status).FirstOrDefault() ?? "PENDING") == "IN_PROGRESS"))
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
            // Query 1: lấy tất cả blocks Active của yard
            var blocks = await _context.Blocks
                .Where(b => b.YardId == yardId && b.Status == "Active")
                .OrderBy(b => b.BlockName)
                .ToListAsync();

            if (blocks.Count == 0)
                return new List<BlockOccupancy>();

            var blockIds = blocks.Select(b => b.BlockId).ToList();

            // Query 2: lấy các vùng DISABLED của từng block
            var exceptions = await _context.BlockExceptions
                .Where(e => blockIds.Contains(e.BlockId) &&
                            e.Type != null && e.Type.ToUpper() == "DISABLED")
                .ToListAsync();

            // Query 3: đếm container IN_YARD, nhóm theo (block_id, size_type)
            var containerCounts = await _context.InventoryLedgerDetails
                .Where(d => d.EndTime == null && blockIds.Contains(d.BlockId) && d.Ledger.Status == "IN_YARD")
                .Join(
                    _context.Containers,
                    d => d.Ledger.IsoCode,
                    c => c.IsoCode,
                    (d, c) => new { d.BlockId, c.SizeType }
                )
                .GroupBy(x => new { x.BlockId, x.SizeType })
                .Select(g => new
                {
                    g.Key.BlockId,
                    g.Key.SizeType,
                    Count = (long)g.Count()
                })
                .ToListAsync();

            // Tính toán phía C# — nhất quán logic cũ
            return blocks.Select(block =>
            {
                // ── Bay vật lý ───────────────────────────────────────────────────────
                // Block prefer 2 TEU (40ft/45ft):
                //   MaxBays = số slot 40ft thực sự, không có khái niệm bay chẵn/lẻ.
                //   physicalBays = MaxBays
                //
                // Block prefer 1 TEU (20ft):
                //   MaxBays đánh theo chuẩn ISO gồm cả bay lẻ (vị trí) và bay chẵn (ảo).
                //   physicalBays = (MaxBays + 1) / 2   [chỉ bay lẻ: 1,3,5,...]
                //   ví dụ MaxBays=39 → (39+1)/2 = 20 vị trí
                long physicalBays = block.PreferredSizeTeu >= 2.0m
                    ? block.MaxBays               // 40ft: mỗi bay = 1 slot 2TEU
                    : (block.MaxBays + 1) / 2;    // 20ft: chỉ bay lẻ

                // Disabled slots — cùng quy tắc
                var disabledSlots = exceptions
                    .Where(e => e.BlockId == block.BlockId)
                    .Sum(e =>
                    {
                        int rawBays = e.ToBay.GetValueOrDefault() - e.FromBay.GetValueOrDefault() + 1;
                        long physDisabledBays = block.PreferredSizeTeu >= 2.0m
                            ? rawBays              // 40ft: không chia
                            : (rawBays + 1) / 2;  // 20ft: chỉ bay lẻ
                        return physDisabledBays
                            * (e.ToRow.GetValueOrDefault() - e.FromRow.GetValueOrDefault() + 1)
                            * (e.ToTier.GetValueOrDefault() - e.FromTier.GetValueOrDefault() + 1);
                    });

                long totalSlots = physicalBays * block.MaxRows * block.MaxTiers;
                long availableSlots = Math.Max(totalSlots - disabledSlots, 0);

                // Capacity TEU
                int teuPerSlot = block.PreferredSizeTeu >= 2.0m ? 2 : 1;
                long capacityTeu = availableSlots * teuPerSlot;




                // Containers đang lưu trong block này
                var counts = containerCounts
                    .Where(c => c.BlockId == block.BlockId)
                    .Select(c => new ContainerCountBySize
                    {
                        SizeType = c.SizeType ?? string.Empty,
                        Count = c.Count
                    })
                    .ToList();

                // occupiedTeu: 20ft = 1 TEU, 40ft/45ft = 2 TEU
                long occupiedTeu = counts.Sum(c =>
                    c.Count * (string.IsNullOrWhiteSpace(c.SizeType) || char.ToUpper(c.SizeType[0]) == '2' ? 1L : 2L));

                var occupancyRate = capacityTeu > 0
                    ? Math.Round((decimal)occupiedTeu / capacityTeu * 100, 2)
                    : 0m;

                return new BlockOccupancy
                {
                    BlockId = block.BlockId,
                    BlockName = block.BlockName,
                    YardId = block.YardId,
                    Status = block.Status ?? string.Empty,
                    MaxBays = block.MaxBays,
                    MaxRows = block.MaxRows,
                    MaxTiers = block.MaxTiers,
                    TotalSlots = availableSlots,
                    PreferredSizeTeu = block.PreferredSizeTeu,
                    CapacityTeu = capacityTeu,
                    OccupiedTeu = occupiedTeu,
                    OccupancyRate = occupancyRate,
                    ContainerCounts = counts,
                };
            }).ToList();
        }

        public async Task<object> GetTopTierMapAsync(int id)
        {
            var block = await _context.Blocks.FindAsync(id);
            if (block == null)
            {
                throw new AppException("Không tìm thấy thông tin block.", System.Net.HttpStatusCode.NotFound);
            }

            var exceptions = await _context.BlockExceptions
                .Where(e => e.BlockId == id)
                .ToListAsync();

            var activeDetails = await _context.InventoryLedgerDetails
                .Include(d => d.Ledger)
                .Where(d => d.EndTime == null && d.BlockId == id && d.Status == "ACTIVE")
                .ToListAsync();

            var activeJobs = await _context.JobOrders
                .Include(j => j.JobProgresses)
                .Where(j => j.BlockId == id)
                .ToListAsync();

            activeJobs = activeJobs.Where(j => 
                j.Status == JobOrderStatus.PENDING || 
                j.Status == JobOrderStatus.IN_PROGRESS || 
                j.Status == JobOrderStatus.PICKED_UP || 
                j.Status == JobOrderStatus.GATE_CHECKED)
                .ToList();

            var slots = new List<object>();

            for (int b = 1; b <= block.MaxBays; b++)
            {
                for (int r = 1; r <= block.MaxRows; r++)
                {
                    var isDisabled = exceptions.Any(e => 
                        e.Type.ToUpper() == "DISABLED" &&
                        b >= e.FromBay && b <= e.ToBay &&
                        r >= e.FromRow && r <= e.ToRow);

                    var isReeferOnly = exceptions.Any(e => 
                        e.Type.ToUpper() == "REEFER_ONLY" &&
                        b >= e.FromBay && b <= e.ToBay &&
                        r >= e.FromRow && r <= e.ToRow);

                    var containerDetails = new List<InventoryLedgerDetail>();
                    foreach (var d in activeDetails)
                    {
                        if (string.IsNullOrEmpty(d.OccupiedPos)) continue;
                        try
                        {
                            var pos = JsonSerializer.Deserialize<Dictionary<string, int>>(d.OccupiedPos, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                            if (pos != null)
                            {
                                int bay = pos.ContainsKey("Bay") ? pos["Bay"] : (pos.ContainsKey("bay") ? pos["bay"] : 0);
                                int row = pos.ContainsKey("Row") ? pos["Row"] : (pos.ContainsKey("row") ? pos["row"] : 0);

                                if (bay == b && row == r)
                                {
                                    containerDetails.Add(d);
                                }
                            }
                        }
                        catch {}
                    }

                    var plannedJobs = new List<JobOrder>();
                    foreach (var j in activeJobs)
                    {
                        if (string.IsNullOrEmpty(j.OccupiedPos)) continue;
                        try
                        {
                            var pos = JsonSerializer.Deserialize<Dictionary<string, int>>(j.OccupiedPos, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                            if (pos != null)
                            {
                                int bay = pos.ContainsKey("Bay") ? pos["Bay"] : (pos.ContainsKey("bay") ? pos["bay"] : 0);
                                int row = pos.ContainsKey("Row") ? pos["Row"] : (pos.ContainsKey("row") ? pos["row"] : 0);

                                if (bay == b && row == r)
                                {
                                    plannedJobs.Add(j);
                                }
                            }
                        }
                        catch {}
                    }

                    int highestOccupiedTier = 0;
                    InventoryLedgerDetail? topDetail = null;

                    foreach (var d in containerDetails)
                    {
                        try
                        {
                            var pos = JsonSerializer.Deserialize<Dictionary<string, int>>(d.OccupiedPos!, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                            int tier = pos.ContainsKey("Tier") ? pos["Tier"] : (pos.ContainsKey("tier") ? pos["tier"] : 0);
                            if (tier > highestOccupiedTier)
                            {
                                highestOccupiedTier = tier;
                                topDetail = d;
                            }
                        }
                        catch {}
                    }

                    int highestPlannedTier = 0;
                    JobOrder? topJob = null;

                    foreach (var j in plannedJobs)
                    {
                        try
                        {
                            var pos = JsonSerializer.Deserialize<Dictionary<string, int>>(j.OccupiedPos!, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                            int tier = pos.ContainsKey("Tier") ? pos["Tier"] : (pos.ContainsKey("tier") ? pos["tier"] : 0);
                            if (tier > highestPlannedTier)
                            {
                                highestPlannedTier = tier;
                                topJob = j;
                            }
                        }
                        catch {}
                    }

                    int displayTier = Math.Max(highestOccupiedTier, highestPlannedTier);
                    string status = "Empty";
                    string isoCode = "";
                    bool isReefer = false;

                    if (highestPlannedTier >= highestOccupiedTier && topJob != null)
                    {
                        status = topJob.Status ?? "PENDING";
                        isoCode = topJob.IsoCode;
                        isReefer = topJob.IsReefer;
                    }
                    else if (topDetail != null)
                    {
                        status = "Occupied";
                        isoCode = topDetail.Ledger.IsoCode;
                        isReefer = topDetail.Ledger.IsReefer;
                    }

                    int targetTier = highestOccupiedTier + 1;
                    bool isFull = targetTier > block.MaxTiers;

                    slots.Add(new
                    {
                        Bay = b,
                        Row = r,
                        Tier = displayTier,
                        Status = status,
                        IsoCode = isoCode,
                        IsReefer = isReefer || isReeferOnly,
                        TargetTier = targetTier,
                        IsFull = isFull,
                        IsDisabled = isDisabled,
                        IsReeferOnly = isReeferOnly
                    });
                }
            }

            return new
            {
                block.BlockId,
                block.BlockName,
                block.MaxBays,
                block.MaxRows,
                block.MaxTiers,
                block.PreferredSizeTeu,
                Slots = slots
            };
        }

        public async Task<object?> SuggestSlotAsync(string isoCode, decimal cargoWeight, int yardId, bool isReefer)
        {
            return await _planningService.GetOptimalSlot(isoCode, cargoWeight, yardId, isReefer);
        }
    }
}
