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

        public async Task<SuggestedSlot?> GetOptimalSlot(string isoCode, decimal cargoWeight, int yardId)
        {
            // 1. Phân tích kích thước container từ ISO Code
            bool is40ftOrMore = !isoCode.StartsWith("2");
            int requiredTeu = is40ftOrMore ? 2 : 1;

            // 2. Lấy danh sách các Block trong Yard
            var blocks = await _context.Blocks
                .Where(b => b.YardId == yardId && b.Status == "Active")
                .ToListAsync();

            if (!blocks.Any()) return null;

            // Lọc Block theo PreferredSizeTeu nếu cần (Ví dụ: Block chuyên 45ft)
            // Tạm thời ưu tiên các Block có cùng PreferredSizeTeu
            var sortedBlocks = blocks.OrderBy(b => Math.Abs(b.PreferredSizeTeu - (is40ftOrMore ? 2.0m : 1.0m)));

            foreach (var block in sortedBlocks)
            {
                // 3. Lấy dữ liệu hiện tại của Block
                var inventory = await _context.InventoryLedgers
                    .Where(i => i.BlockId == block.BlockId && i.GateOutTime == null)
                    .ToListAsync();

                var exceptions = await _context.BlockExceptions
                    .Where(e => e.BlockId == block.BlockId)
                    .ToListAsync();

                // Chuyển đổi inventory sang dạng dễ truy vấn
                var occupiedMap = inventory
                    .Select(i => {
                        try {
                            return new { 
                                Pos = JsonSerializer.Deserialize<PositionDto>(i.OccupiedPos ?? "{}", _jsonOptions),
                                Weight = i.CargoWeight,
                                Length = i.IsoCode.StartsWith("2") ? 20 : 40
                            };
                        } catch { return null; }
                    })
                    .Where(x => x?.Pos != null)
                    .ToList();

                // 4. Tìm kiếm Slot (Quét từ Bay -> Row -> Tier)
                // Quy tắc Bay: 20ft -> lẻ, 40/45ft -> chẵn
                for (int b = is40ftOrMore ? 2 : 1; b <= block.MaxBays; b += 2)
                {
                    for (int r = 1; r <= block.MaxRows; r++)
                    {
                        // Kiểm tra giới hạn trọng tải cho Stack (Bay, Row) hiện tại
                        decimal stackLimit = GetStackLimit(block, exceptions, b, r);
                        decimal currentStackWeight = occupiedMap!
                            .Where(x => x!.Pos!.Bay == b && x.Pos.Row == r)
                            .Sum(x => x!.Weight);

                        if (currentStackWeight + cargoWeight > stackLimit) continue;

                        // Tìm Tier trống thấp nhất
                        for (int t = 1; t <= block.MaxTiers; t++)
                        {
                            // Kiểm tra xem slot này đã bị chiếm chưa
                            bool isOccupied = occupiedMap!.Any(x => x!.Pos!.Bay == b && x.Pos.Row == r && x.Pos.Tier == t);
                            if (isOccupied) continue;

                            // Kiểm tra an toàn: Không đặt 20ft lên 40ft (Nếu đây là con 20ft)
                            if (!is40ftOrMore && t > 1)
                            {
                                var below = occupiedMap!.FirstOrDefault(x => x!.Pos!.Bay == b && x.Pos.Row == r && x.Pos.Tier == t - 1);
                                if (below != null && below.Length > 20) continue; 
                            }
                            
                            // Kiểm tra an toàn: Không đặt con nặng lên con nhẹ (Stability)
                            if (t > 1) 
                            {
                                var below = occupiedMap!.FirstOrDefault(x => x!.Pos!.Bay == b && x.Pos.Row == r && x.Pos.Tier == t - 1);
                                if (below != null && below.Weight < cargoWeight * 0.8m) 
                                {
                                    continue; // Bỏ qua nếu con dưới quá nhẹ so với con trên
                                }
                            }

                            // Kiểm tra vùng khuyết (Exceptions)
                            bool isDisabled = exceptions.Any(e => 
                                e.Type == "DISABLED" && 
                                b >= e.FromBay && b <= e.ToBay &&
                                r >= e.FromRow && r <= e.ToRow &&
                                t >= e.FromTier && t <= e.ToTier);
                            
                            if (isDisabled) continue;

                            // Nếu thỏa mãn tất cả: Trả về kết quả
                            return new SuggestedSlot
                            {
                                BlockId = block.BlockId,
                                BlockName = block.BlockName,
                                Bay = b,
                                Row = r,
                                Tier = t,
                                Message = "Vị trí tối ưu dựa trên quy tắc trọng tải và kích thước."
                            };
                        }
                    }
                }
            }

            return null;
        }

        private decimal GetStackLimit(Block block, List<BlockException> exceptions, int bay, int row)
        {
            // Kiểm tra xem có Override trọng tải nào cho Stack này không
            var overrideExc = exceptions.FirstOrDefault(e => 
                e.WeightLimitOverride.HasValue &&
                bay >= e.FromBay && bay <= e.ToBay &&
                row >= e.FromRow && row <= e.ToRow);

            return overrideExc?.WeightLimitOverride ?? block.DefaultStackWeightLimit;
        }
    }
}
