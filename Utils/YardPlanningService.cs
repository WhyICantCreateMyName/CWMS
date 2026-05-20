using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace CWMS_API.Utils
{
    public class YardPlanningService
    {
        private readonly DBContext _context;
        private readonly JsonSerializerOptions _jsonOptions;
        public YardPlanningService(DBContext context)
        {
            _context = context;
            _jsonOptions = new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true,
                PropertyNamingPolicy = SnakeCaseNamingPolicy.Instance
            };
        }
        public class SuggestedSlot
        {
            public int BlockId { get; set; }
            public string BlockName { get; set; } = string.Empty;
            public int Bay { get; set; }
            public int Row { get; set; }
            public int Tier { get; set; }
            public string Message { get; set; } = string.Empty;
        }
        private class PositionDto
        {
            public int Bay { get; set; }
            public int Row { get; set; }
            public int Tier { get; set; }
        }
        public async Task<SuggestedSlot?> GetOptimalSlot(string isoCode, decimal cargoWeight, int yardId, bool isReefer = false)
        {
            bool is40ftOrMore = !isoCode.StartsWith("2");
            int requiredTeu = is40ftOrMore ? 2 : 1;
            var blocks = await _context.Blocks
                .Where(b => b.YardId == yardId && b.Status == "Active")
                .ToListAsync();

            if (!blocks.Any()) return null;
            var sortedBlocks = blocks.OrderBy(b => Math.Abs(b.PreferredSizeTeu - (is40ftOrMore ? 2.0m : 1.0m))).ToList();
            if (isReefer)
            {
                var reeferSlot = await FindSlot(sortedBlocks, cargoWeight, is40ftOrMore, true);
                if (reeferSlot != null) return reeferSlot;
            }
            return await FindSlot(sortedBlocks, cargoWeight, is40ftOrMore, false);
        }
        private async Task<SuggestedSlot?> FindSlot(List<Block> sortedBlocks, decimal cargoWeight, bool is40ftOrMore, bool requireReefer)
        {
            foreach (var block in sortedBlocks)
            {
                var inventory = await _context.InventoryLedgers
                    .Where(i => i.BlockId == block.BlockId && i.GateOutTime == null)
                    .ToListAsync();
                var exceptions = await _context.BlockExceptions
                    .Where(e => e.BlockId == block.BlockId)
                    .ToListAsync();
                if (requireReefer && !exceptions.Any(e => e.Type == "REEFER_ONLY"))
                    continue;
                var pendingJobs = await _context.JobOrders
                    .Where(j => j.BlockId == block.BlockId && (j.Status == "Pending" || j.Status == "InProgress") && j.OccupiedPos != null)
                    .ToListAsync();
                var occupiedMap = inventory
                    .Select(i =>
                    {
                        try
                        {
                            return new
                            {
                                Pos = JsonSerializer.Deserialize<PositionDto>(i.OccupiedPos ?? "{}", _jsonOptions),
                                Weight = i.CargoWeight,
                                Length = i.IsoCode.StartsWith("2") ? 20 : 40
                            };
                        }
                        catch { return null; }
                    })
                    .Concat(pendingJobs.Select(j =>
                    {
                        try
                        {
                            return new
                            {
                                Pos = JsonSerializer.Deserialize<PositionDto>(j.OccupiedPos ?? "{}", _jsonOptions),
                                Weight = j.CargoWeight ?? 0m,
                                Length = j.IsoCode.StartsWith("2") ? 20 : 40
                            };
                        }
                        catch { return null; }
                    }))
                    .Where(x => x?.Pos != null)
                    .ToList();
                for (int b = is40ftOrMore ? 2 : 1; b <= block.MaxBays; b += 2)
                {
                    for (int r = 1; r <= block.MaxRows; r++)
                    {
                        decimal stackLimit = GetStackLimit(block, exceptions, b, r);
                        decimal currentStackWeight = occupiedMap!
                            .Where(x => x!.Pos!.Bay == b && x.Pos.Row == r)
                            .Sum(x => x!.Weight);
                        if (currentStackWeight + cargoWeight > stackLimit) continue;
                        for (int t = 1; t <= block.MaxTiers; t++)
                        {
                            bool isOccupied = occupiedMap!.Any(x => x!.Pos!.Bay == b && x.Pos.Row == r && x.Pos.Tier == t);
                            if (isOccupied) continue;
                            if (!is40ftOrMore && t > 1)
                            {
                                var below = occupiedMap!.FirstOrDefault(x => x!.Pos!.Bay == b && x.Pos.Row == r && x.Pos.Tier == t - 1);
                                if (below != null && below.Length > 20) continue;
                            }
                            if (t > 1)
                            {
                                var below = occupiedMap!.FirstOrDefault(x => x!.Pos!.Bay == b && x.Pos.Row == r && x.Pos.Tier == t - 1);
                                if (below != null && below.Weight < cargoWeight * 0.8m)
                                {
                                    continue;
                                }
                            }
                            bool isDisabled = exceptions.Any(e =>
                                e.Type == "DISABLED" &&
                                b >= e.FromBay && b <= e.ToBay &&
                                r >= e.FromRow && r <= e.ToRow &&
                                t >= e.FromTier && t <= e.ToTier);

                            if (isDisabled) continue;
                            bool isReeferSlot = exceptions.Any(e =>
                                e.Type == "REEFER_ONLY" &&
                                b >= e.FromBay && b <= e.ToBay &&
                                r >= e.FromRow && r <= e.ToRow &&
                                t >= e.FromTier && t <= e.ToTier);
                            if (requireReefer && !isReeferSlot) continue;
                            return new SuggestedSlot
                            {
                                BlockId = block.BlockId,
                                BlockName = block.BlockName,
                                Bay = b,
                                Row = r,
                                Tier = t,
                                Message = requireReefer ? "Vị trí có ổ cắm điện lạnh (Reefer)." : "Vị trí tối ưu dựa trên quy tắc trọng tải và kích thước."
                            };
                        }
                    }
                }
            }

            return null;
        }
        private decimal GetStackLimit(Block block, List<BlockException> exceptions, int bay, int row)
        {
            var overrideExc = exceptions.FirstOrDefault(e =>
                e.WeightLimitOverride.HasValue &&
                bay >= e.FromBay && bay <= e.ToBay &&
                row >= e.FromRow && row <= e.ToRow);
            return overrideExc?.WeightLimitOverride ?? block.DefaultStackWeightLimit;
        }
    }
}