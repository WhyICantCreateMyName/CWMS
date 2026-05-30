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

        private class OccupiedEntry
        {
            public int Bay { get; set; }
            public int Row { get; set; }
            public int Tier { get; set; }
            public decimal Weight { get; set; }
            public int LengthFt { get; set; }
            /// <summary>true nếu container 45ft+ đã chiếm 4 outer odd bays (e-3, e-1, e+1, e+3)</summary>
            public bool BlockedAround { get; set; }
        }

        // Dùng ContainerIsoMapping.LengthMap để xác định chiều dài chính xác
        private static int GetLengthFt(string? sizeType)
        {
            if (string.IsNullOrEmpty(sizeType)) return 20;
            return ContainerIsoMapping.LengthMap.GetValueOrDefault(char.ToUpperInvariant(sizeType[0]), 20);
        }

        /// <summary>
        /// Gợi ý vị trí tối ưu để xếp container vào bãi.
        /// Fallback chain tường minh theo kích thước:
        ///   45ft → block 2.25 TEU → block 2.0 TEU → block 1.0 TEU
        ///   40ft → block 2.0 TEU → block 1.0 TEU
        ///   20ft → block 1.0 TEU → bất kỳ
        /// </summary>
        public async Task<SuggestedSlot?> GetOptimalSlot(string isoCode, decimal cargoWeight, int yardId, bool isReefer = false)
        {
            // Lookup SizeType để xác định chiều dài chính xác
            var container = await _context.Containers
                .AsNoTracking()
                .FirstOrDefaultAsync(c => c.IsoCode == isoCode);

            int lengthFt = GetLengthFt(container?.SizeType);
            bool is45ft = lengthFt >= 45;
            bool is40ftOrMore = lengthFt >= 40;

            var blocks = await _context.Blocks
                .Where(b => b.YardId == yardId && b.Status == "Active")
                .ToListAsync();

            if (!blocks.Any()) return null;

            // --- Fix A: Fallback chain tường minh ---
            // Xây dựng danh sách pass theo thứ tự ưu tiên
            List<List<Block>> blockPasses;
            if (is45ft)
            {
                // 45ft: ưu tiên block 2.25 → 2.0 → 1.0
                blockPasses = new()
                {
                    blocks.Where(b => b.PreferredSizeTeu == 2.25m).ToList(),
                    blocks.Where(b => b.PreferredSizeTeu == 2.0m).ToList(),
                    blocks.Where(b => b.PreferredSizeTeu == 1.0m).ToList(),
                    blocks.Where(b => b.PreferredSizeTeu != 2.25m && b.PreferredSizeTeu != 2.0m && b.PreferredSizeTeu != 1.0m).ToList()
                };
            }
            else if (is40ftOrMore)
            {
                // 40ft: ưu tiên block 2.0 → 1.0
                blockPasses = new()
                {
                    blocks.Where(b => b.PreferredSizeTeu == 2.0m).ToList(),
                    blocks.Where(b => b.PreferredSizeTeu == 1.0m).ToList(),
                    blocks.Where(b => b.PreferredSizeTeu != 2.0m && b.PreferredSizeTeu != 1.0m).ToList()
                };
            }
            else
            {
                // 20ft: ưu tiên block 1.0 → bất kỳ
                blockPasses = new()
                {
                    blocks.Where(b => b.PreferredSizeTeu == 1.0m).ToList(),
                    blocks.Where(b => b.PreferredSizeTeu != 1.0m).ToList()
                };
            }

            // Batch load dữ liệu 1 lần cho toàn bộ blocks
            var blockIds = blocks.Select(b => b.BlockId).ToList();

            var allInventory = await _context.InventoryLedgers
                .AsNoTracking()
                .Where(i => blockIds.Contains(i.BlockId) && i.GateOutTime == null)
                .ToListAsync();

            var allExceptions = await _context.BlockExceptions
                .AsNoTracking()
                .Where(e => blockIds.Contains(e.BlockId))
                .ToListAsync();

            var inventoryIsoCodes = allInventory.Select(i => i.IsoCode).Distinct().ToList();
            var containerSizeMap = await _context.Containers
                .AsNoTracking()
                .Where(c => inventoryIsoCodes.Contains(c.IsoCode))
                .Select(c => new { c.IsoCode, c.SizeType })
                .ToDictionaryAsync(c => c.IsoCode, c => c.SizeType);

            var allPendingJobs = await _context.JobOrders
                .AsNoTracking()
                .Where(j => blockIds.Contains(j.BlockId ?? 0) && j.OccupiedPos != null)
                .Select(j => new
                {
                    j.BlockId,
                    j.OccupiedPos,
                    j.CargoWeight,
                    j.IsoCode,
                    LatestStatus = j.JobProgresses
                        .OrderByDescending(p => p.CompletedAt)
                        .Select(p => p.Status)
                        .FirstOrDefault()
                })
                .Where(j => j.LatestStatus == "PENDING" || j.LatestStatus == "IN_PROGRESS")
                .ToListAsync();

            // Duyệt từng pass theo thứ tự ưu tiên
            foreach (var passBlocks in blockPasses)
            {
                if (!passBlocks.Any()) continue;

                // Ưu tiên reefer trước trong mỗi pass
                if (isReefer)
                {
                    var reeferSlot = FindSlot(passBlocks, allInventory, allExceptions, allPendingJobs,
                        containerSizeMap, cargoWeight, is40ftOrMore, is45ft, requireReefer: true);
                    if (reeferSlot != null) return reeferSlot;
                }

                var slot = FindSlot(passBlocks, allInventory, allExceptions, allPendingJobs,
                    containerSizeMap, cargoWeight, is40ftOrMore, is45ft, requireReefer: false);
                if (slot != null) return slot;
            }

            return null;
        }

        private SuggestedSlot? FindSlot(
            List<Block> blocksToSearch,
            List<InventoryLedger> allInventory,
            List<BlockException> allExceptions,
            IEnumerable<dynamic> allPendingJobs,
            Dictionary<string, string> containerSizeMap,
            decimal cargoWeight,
            bool is40ftOrMore,
            bool is45ft,
            bool requireReefer)
        {
            foreach (var block in blocksToSearch)
            {
                var inventory = allInventory.Where(i => i.BlockId == block.BlockId).ToList();
                var exceptions = allExceptions.Where(e => e.BlockId == block.BlockId).ToList();

                if (requireReefer && !exceptions.Any(e => e.Type == "REEFER_ONLY"))
                    continue;

                var pendingForBlock = allPendingJobs
                    .Where(j => j.BlockId == block.BlockId)
                    .ToList();

                // Xây dựng occupied map
                var occupiedMap = new List<OccupiedEntry>();

                foreach (var inv in inventory)
                {
                    try
                    {
                        var pos = JsonSerializer.Deserialize<JsonElement>(inv.OccupiedPos ?? "{}");
                        int bay = pos.TryGetProperty("bay", out var b) ? b.GetInt32() :
                                  pos.TryGetProperty("Bay", out var B) ? B.GetInt32() : 0;
                        int row = pos.TryGetProperty("row", out var r) ? r.GetInt32() :
                                  pos.TryGetProperty("Row", out var R) ? R.GetInt32() : 0;
                        int tier = pos.TryGetProperty("tier", out var t) ? t.GetInt32() :
                                   pos.TryGetProperty("Tier", out var T) ? T.GetInt32() : 0;
                        if (bay == 0) continue;

                        containerSizeMap.TryGetValue(inv.IsoCode, out var sizeType);
                        occupiedMap.Add(new OccupiedEntry
                        {
                            Bay = bay, Row = row, Tier = tier,
                            Weight = inv.CargoWeight,
                            LengthFt = GetLengthFt(sizeType),
                            BlockedAround = inv.BlockedAround
                        });
                    }
                    catch { }
                }

                foreach (var job in pendingForBlock)
                {
                    try
                    {
                        var pos = JsonSerializer.Deserialize<JsonElement>((string)(job.OccupiedPos ?? "{}"));
                        int bay = pos.TryGetProperty("bay", out var b) ? b.GetInt32() :
                                  pos.TryGetProperty("Bay", out var B) ? B.GetInt32() : 0;
                        int row = pos.TryGetProperty("row", out var r) ? r.GetInt32() :
                                  pos.TryGetProperty("Row", out var R) ? R.GetInt32() : 0;
                        int tier = pos.TryGetProperty("tier", out var t) ? t.GetInt32() :
                                   pos.TryGetProperty("Tier", out var T) ? T.GetInt32() : 0;
                        if (bay == 0) continue;

                        containerSizeMap.TryGetValue((string)job.IsoCode, out var sizeType);
                        occupiedMap.Add(new OccupiedEntry
                        {
                            Bay = bay, Row = row, Tier = tier,
                            Weight = (decimal)(job.CargoWeight ?? 0),
                            LengthFt = GetLengthFt(sizeType),
                            BlockedAround = false // pending jobs chưa có blocked_around
                        });
                    }
                    catch { }
                }

                // --- Fix B: Tính tập hợp bay bị block bởi container 45ft ---
                // 45ft tại even bay e:
                //   - Bays e-1, e+1: inner odd bays đã bị chiếm (giống 40ft) → không cần thêm
                //   - Bays e-3, e+3: outer odd bays bị phần thò ra của 45ft lấn vào → phải block
                // Tầng trên e±3: Fix 2 (below==null) tự xử lý cascading — không cần thêm vào set
                var blockedSurroundingSet = new HashSet<(int bay, int row, int tier)>();
                foreach (var entry in occupiedMap.Where(x => x.BlockedAround))
                {
                    int e = entry.Bay;
                    // Chỉ 2 outer odd bay bị lấn chiếm vật lý bởi phần thừa của 45ft
                    int[] outerBays = { e - 3, e + 3 };
                    foreach (int outerBay in outerBays)
                    {
                        if (outerBay >= 1 && outerBay <= block.MaxBays)
                            blockedSurroundingSet.Add((outerBay, entry.Row, entry.Tier));
                    }
                }


                // Bay iteration: 20ft=odd bays (1,3,5...), 40ft+=even 4k+2 (2,6,10...)
                int bayStart = is40ftOrMore ? 2 : 1;
                int bayStep = is40ftOrMore ? 4 : 2;

                // --- Fix C: 45ft duyệt tier từ cao nhất xuống để tiết kiệm diện tích ---
                var tierRange = is45ft
                    ? Enumerable.Range(1, block.MaxTiers).Reverse()
                    : Enumerable.Range(1, block.MaxTiers);

                for (int b = bayStart; b <= block.MaxBays; b += bayStep)
                {
                    // --- Fix C-extra: 45ft ưu tiên row có stack cao nhất để giảm chi phí blocked_around ---
                    // Lý do: đặt 45ft ở tier 4 trên stack 3 tầng → chỉ mất 4 outer slot ở tier 4
                    //        đặt 45ft ở tier 1 trên row trống → Fix 2 block toàn bộ stack trên 4 outer bay
                    var rowRange = is45ft
                        ? Enumerable.Range(1, block.MaxRows)
                            .OrderByDescending(r => occupiedMap
                                .Where(x => x.Bay == b && x.Row == r)
                                .Select(x => x.Tier)
                                .DefaultIfEmpty(0)
                                .Max())
                        : Enumerable.Range(1, block.MaxRows);

                    foreach (int r in rowRange)
                    {
                        decimal stackLimit = GetStackLimit(block, exceptions, b, r);
                        decimal currentStackWeight = occupiedMap
                            .Where(x => x.Bay == b && x.Row == r)
                            .Sum(x => x.Weight);
                        if (currentStackWeight + cargoWeight > stackLimit) continue;

                        foreach (int t in tierRange)
                        {
                            bool isOccupied = occupiedMap.Any(x => x.Bay == b && x.Row == r && x.Tier == t);
                            if (isOccupied) continue;

                            // Fix B: kiểm tra slot có bị outer-block bởi 45ft lân cận không
                            if (blockedSurroundingSet.Contains((b, r, t))) continue;

                            // Fix 2: Không đặt lên không khí (tầng dưới phải có container)
                            if (t > 1)
                            {
                                var below = occupiedMap.FirstOrDefault(x => x.Bay == b && x.Row == r && x.Tier == t - 1);
                                if (below == null) continue;

                                // Không chồng 20ft lên 40ft/45ft
                                if (!is40ftOrMore && below.LengthFt > 20) continue;

                                // Trọng lượng tầng dưới phải >= 80% tầng trên
                                if (below.Weight < cargoWeight * 0.8m) continue;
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
                                Message = requireReefer
                                    ? "Vị trí có ổ cắm điện lạnh (Reefer)."
                                    : $"Vị trí tối ưu ({(is45ft ? "45ft — xếp tier cao để tiết kiệm diện tích" : is40ftOrMore ? "40ft" : "20ft")})."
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