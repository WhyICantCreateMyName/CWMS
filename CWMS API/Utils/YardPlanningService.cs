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
                .Include(i => i.LedgerDetails)
                .Where(i => i.GateOutTime == null && i.LedgerDetails.Any(d => d.EndTime == null && blockIds.Contains(d.BlockId)))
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
                .Where(j => j.LatestStatus == "PENDING" || j.LatestStatus == "IN_PROGRESS" || j.LatestStatus == "PICKED_UP" || j.LatestStatus == "GATE_CHECKED")
                .ToListAsync();

            // Duyệt toàn bộ passes để tìm ô lạnh trước (nếu là container lạnh)
            if (isReefer)
            {
                foreach (var passBlocks in blockPasses)
                {
                    if (!passBlocks.Any()) continue;
                    var reeferSlot = FindSlot(passBlocks, allInventory, allExceptions, allPendingJobs,
                        containerSizeMap, cargoWeight, is40ftOrMore, is45ft, requireReefer: true);
                    if (reeferSlot != null) return reeferSlot;
                }
            }

            // Nếu không phải container lạnh, hoặc không tìm thấy ô lạnh nào trống, duyệt lại các pass để tìm ô thường
            foreach (var passBlocks in blockPasses)
            {
                if (!passBlocks.Any()) continue;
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
                            Bay = bay,
                            Row = row,
                            Tier = tier,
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
                            Bay = bay,
                            Row = row,
                            Tier = tier,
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
                            // 1. Kiểm tra bản thân ô bay có bị chiếm dụng không
                            bool isOccupiedDirect = occupiedMap.Any(x => x.Bay == b && x.Row == r && x.Tier == t);
                            if (isOccupiedDirect) continue;

                            // 2. Kiểm tra va chạm chéo (overlap) tránh đè lên các container kích thước khác
                            if (is40ftOrMore)
                            {
                                // Nếu cont 40ft+: Hai ô 20ft bên cạnh (b-1, b+1) cùng Row/Tier phải trống
                                bool hasNeighborCollision = occupiedMap.Any(x =>
                                    x.Row == r && x.Tier == t &&
                                    (x.Bay == b - 1 || x.Bay == b + 1)
                                );
                                if (hasNeighborCollision) continue;
                            }
                            else
                            {
                                // Nếu cont 20ft: Các ô chẵn bên cạnh (b-1, b+1) không được chứa cont 40ft+
                                bool has40ftNeighborCollision = occupiedMap.Any(x =>
                                    x.Row == r && x.Tier == t &&
                                    (x.Bay == b - 1 || x.Bay == b + 1) &&
                                    x.LengthFt >= 40
                                );
                                if (has40ftNeighborCollision) continue;
                            }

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

        // ---------------------------------------------------------------------------
        // Helpers dùng chung cho GetOptimalSlot và ScheduleRepositionJobsAsync
        // ---------------------------------------------------------------------------

        /// <summary>Parse JSON OccupiedPos → (bay, row, tier). Trả về null nếu lỗi.</summary>
        private static (int bay, int row, int tier)? ParsePos(string? json)
        {
            if (string.IsNullOrEmpty(json)) return null;
            try
            {
                var el = JsonSerializer.Deserialize<JsonElement>(json);
                int bay = el.TryGetProperty("bay", out var b) ? b.GetInt32() :
                           el.TryGetProperty("Bay", out var B) ? B.GetInt32() : 0;
                int row = el.TryGetProperty("row", out var r) ? r.GetInt32() :
                           el.TryGetProperty("Row", out var R) ? R.GetInt32() : 0;
                int tier = el.TryGetProperty("tier", out var t) ? t.GetInt32() :
                           el.TryGetProperty("Tier", out var T) ? T.GetInt32() : 0;
                return (bay, row, tier);
            }
            catch { return null; }
        }

        /// <summary>
        /// Xây tập (bay, row, tier) bị block vật lý bởi phần nhô ra của container 45ft lân cận
        /// (outer odd bay ±3 so với even bay của 45ft).
        /// </summary>
        private static HashSet<(int bay, int row, int tier)> BuildBlockedSurroundingSet(
            IEnumerable<InventoryLedgerDetail> detailsInBlock, int maxBays)
        {
            var set = new HashSet<(int, int, int)>();
            foreach (var d in detailsInBlock.Where(x => x.BlockedAround))
            {
                var p = ParsePos(d.OccupiedPos);
                if (p == null || p.Value.bay == 0) continue;
                int e = p.Value.bay, r = p.Value.row, t = p.Value.tier;
                foreach (int outerBay in new[] { e - 3, e + 3 })
                    if (outerBay >= 1 && outerBay <= maxBays)
                        set.Add((outerBay, r, t));
            }
            return set;
        }

        /// <summary>
        /// Trả về danh sách bay lân cận theo thứ tự ưu tiên dịch chuyển,
        /// dựa trên loại block (40ft+ hay 20ft) và kích thước container.
        /// </summary>
        private static IEnumerable<int> GetNeighborBays(int bay, decimal preferredSizeTeu, bool is40ftOrMore)
        {
            if (preferredSizeTeu >= 2.0m)
                // Block 40ft+: đánh số tuần tự 1, 2, 3...
                return new[] { bay, bay - 1, bay + 1, bay - 2, bay + 2, bay - 3, bay + 3 };

            // Block 20ft
            return is40ftOrMore
                // Container 2TEU vào block 1TEU: bay % 4 == 2 (2, 6, 10...) → lệch 4
                ? new[] { bay, bay - 4, bay + 4, bay - 8, bay + 8, bay - 12, bay + 12 }
                // Container 1TEU vào block 1TEU: bay lẻ → lệch chẵn
                : new[] { bay, bay - 2, bay + 2, bay - 4, bay + 4, bay - 6, bay + 6 };
        }

        // ---------------------------------------------------------------------------

        /// <summary>
        /// Tạo REPOSITION jobs cho các container nằm trên container vừa được PICKED_UP (GATEOUT).
        /// Method chỉ add entity vào DbContext – caller phải gọi SaveChangesAsync().
        /// </summary>
        public async Task ScheduleRepositionJobsAsync(InventoryLedgerDetail activeDetail, int? yardId)
        {
            var rootPos = ParsePos(activeDetail.OccupiedPos);
            if (rootPos == null || rootPos.Value.bay == 0) return;

            int bay = rootPos.Value.bay, row = rootPos.Value.row, tier = rootPos.Value.tier;

            // Load toàn bộ container đang ACTIVE trong block (kèm Ledger để lấy IsoCode, CargoWeight…)
            var activeDetailsInBlock = await _context.InventoryLedgerDetails
                .Include(d => d.Ledger)
                .Where(d => d.EndTime == null && d.BlockId == activeDetail.BlockId && d.Status == "ACTIVE")
                .ToListAsync();

            // Tìm các container nằm trên container vừa bị gắp (cùng bay/row, tier cao hơn)
            var detailsToShift = activeDetailsInBlock
                .Select(d => new { Detail = d, Pos = ParsePos(d.OccupiedPos) })
                .Where(x => x.Pos.HasValue
                         && x.Pos.Value.bay == bay
                         && x.Pos.Value.row == row
                         && x.Pos.Value.tier > tier)
                .OrderByDescending(x => x.Pos!.Value.tier)
                .Select(x => x.Detail)
                .ToList();

            if (!detailsToShift.Any()) return;

            var block = await _context.Blocks.FindAsync(activeDetail.BlockId);
            if (block == null) return;

            // (bay, row) → max tier hiện tại – dùng để cập nhật trạng thái trong vòng lặp
            var occupiedSlots = activeDetailsInBlock
                .Select(d => ParsePos(d.OccupiedPos))
                .Where(p => p.HasValue && p!.Value.bay > 0 && p.Value.row > 0)
                .GroupBy(p => (p!.Value.bay, p.Value.row))
                .ToDictionary(g => g.Key, g => g.Max(p => p!.Value.tier));

            var blockedSurroundingSet = BuildBlockedSurroundingSet(activeDetailsInBlock, block.MaxBays);

            int restackTierCounter = 1;

            foreach (var d in detailsToShift)
            {
                // Xác định kích thước thực tế của container cần dịch chuyển
                var containerToShift = await _context.Containers
                    .AsNoTracking()
                    .FirstOrDefaultAsync(c => c.IsoCode == d.Ledger.IsoCode);

                int lengthFt = GetLengthFt(containerToShift?.SizeType);
                bool isShift40ftOrMore = lengthFt >= 40;
                bool isShift45ft = lengthFt >= 45;

                var neighborBays = GetNeighborBays(bay, block.PreferredSizeTeu, isShift40ftOrMore);

                bool slotFound = false;
                int targetBay = 0, targetRow = 0, targetTier = 0;

                foreach (var nb in neighborBays)
                {
                    if (nb < 1 || nb > block.MaxBays) continue;

                    // 45ft: ưu tiên row có stack cao nhất để giảm blocked_around
                    IEnumerable<int> rowRange = Enumerable.Range(1, block.MaxRows);
                    if (isShift45ft)
                        rowRange = rowRange.OrderByDescending(nr =>
                            occupiedSlots.GetValueOrDefault((nb, nr), 0));

                    foreach (int nr in rowRange)
                    {
                        if (nb == bay && nr == row) continue;

                        var slotKey = (bay: nb, row: nr);
                        int currentMaxTier = occupiedSlots.GetValueOrDefault(slotKey, 0);
                        if (currentMaxTier >= block.MaxTiers) continue;

                        int nextTier = currentMaxTier + 1;
                        if (blockedSurroundingSet.Contains((nb, nr, nextTier))) continue;

                        targetBay = nb;
                        targetRow = nr;
                        targetTier = nextTier;
                        slotFound = true;
                        occupiedSlots[slotKey] = targetTier; // phản ánh vị trí vừa cấp phát
                        break;
                    }
                    if (slotFound) break;
                }

                if (!slotFound) { targetBay = bay; targetRow = 0; targetTier = 0; }

                // --- Tạo lệnh REPOSITION dịch chuyển ---
                var shiftJob = new JobOrder
                {
                    JobId = Guid.NewGuid(),
                    JobType = JobOrderType.REPOSITION,
                    IsoCode = d.Ledger.IsoCode,
                    YardId = yardId,
                    BlockId = activeDetail.BlockId,
                    ContractId = d.Ledger.ContractId,
                    CargoWeight = d.Ledger.CargoWeight,
                    IsReefer = d.Ledger.IsReefer,
                    Status = JobOrderStatus.PENDING,
                    CreateAt = DateTime.UtcNow,
                    OccupiedPos = JsonSerializer.Serialize(new { bay = targetBay, row = targetRow, tier = targetTier })
                };
                _context.JobOrders.Add(shiftJob);
                _context.JobProgresses.Add(new JobProgress
                {
                    ProgressId = Guid.NewGuid(),
                    JobId = shiftJob.JobId,
                    Status = JobOrderStatus.PENDING,
                    CompletedAt = DateTime.UtcNow
                });

                // Nếu không tìm được slot trống, tạo thêm lệnh restack về cùng bay/row
                if (!slotFound)
                {
                    var restackJob = new JobOrder
                    {
                        JobId = Guid.NewGuid(),
                        JobType = JobOrderType.REPOSITION,
                        IsoCode = d.Ledger.IsoCode,
                        YardId = yardId,
                        BlockId = activeDetail.BlockId,
                        ContractId = d.Ledger.ContractId,
                        CargoWeight = d.Ledger.CargoWeight,
                        IsReefer = d.Ledger.IsReefer,
                        Status = JobOrderStatus.PENDING,
                        CreateAt = DateTime.UtcNow.AddSeconds(1),
                        OccupiedPos = JsonSerializer.Serialize(new { bay, row, tier = restackTierCounter })
                    };
                    _context.JobOrders.Add(restackJob);
                    _context.JobProgresses.Add(new JobProgress
                    {
                        ProgressId = Guid.NewGuid(),
                        JobId = restackJob.JobId,
                        Status = JobOrderStatus.PENDING,
                        CompletedAt = DateTime.UtcNow.AddSeconds(1)
                    });
                    restackTierCounter++;
                }
            }
        }
    }
}