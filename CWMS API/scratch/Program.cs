using System;
using Microsoft.EntityFrameworkCore;
using CWMS_API.Models;
using CWMS_API.Utils;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Text.Json;

namespace Scratch
{
    class Program
    {
        static async System.Threading.Tasks.Task Main(string[] args)
        {
            Console.WriteLine("Deep debugging FindSlot for 20ft container in Block 2...");

            string connString = "Host=localhost;Port=5432;Database=CWMS;Username=postgres;Password=123456";

            var optionsBuilder = new DbContextOptionsBuilder<DBContext>();
            optionsBuilder.UseNpgsql(connString);

            using (var context = new DBContext(optionsBuilder.Options))
            {
                int yardId = 1;
                decimal cargoWeight = 20000;
                string isoCode = "TCHP9913241"; // 20ft container
                
                var container = await context.Containers.FirstOrDefaultAsync(c => c.IsoCode == isoCode);
                if (container == null)
                {
                    container = new Container { IsoCode = isoCode, SizeType = "20GP", MaxPayload = 30480, TareWeight = 2250, Status = "Active" };
                    context.Containers.Add(container);
                    await context.SaveChangesAsync();
                }

                int lengthFt = 20;
                bool is45ft = false;
                bool is40ftOrMore = false;

                var blocks = await context.Blocks.Where(b => b.YardId == yardId && b.Status == "Active").ToListAsync();
                var blockIds = blocks.Select(b => b.BlockId).ToList();

                var allInventory = await context.InventoryLedgers
                    .Include(i => i.LedgerDetails)
                    .Where(i => i.GateOutTime == null && i.LedgerDetails.Any(d => d.EndTime == null && blockIds.Contains(d.BlockId)))
                    .ToListAsync();

                var allExceptions = await context.BlockExceptions.Where(e => blockIds.Contains(e.BlockId)).ToListAsync();

                var inventoryIsoCodes = allInventory.Select(i => i.IsoCode).Distinct().ToList();
                var containerSizeMap = await context.Containers
                    .Where(c => inventoryIsoCodes.Contains(c.IsoCode))
                    .ToDictionaryAsync(c => c.IsoCode, c => c.SizeType);

                var block = blocks.FirstOrDefault(b => b.BlockId == 5); // Block 2
                Console.WriteLine($"\n--- TRACING BLOCK: {block.BlockName} (Id: {block.BlockId}), Size: {block.PreferredSizeTeu} ---");
                
                var inventory = allInventory.Where(i => i.BlockId == block.BlockId).ToList();
                var exceptions = allExceptions.Where(e => e.BlockId == block.BlockId).ToList();

                var occupiedMap = new List<OccupiedEntry>();
                foreach (var inv in inventory)
                {
                    try
                    {
                        var pos = JsonSerializer.Deserialize<JsonElement>(inv.OccupiedPos ?? "{}");
                        int b = pos.TryGetProperty("bay", out var jb) ? jb.GetInt32() : 0;
                        int r = pos.TryGetProperty("row", out var jr) ? jr.GetInt32() : 0;
                        int t = pos.TryGetProperty("tier", out var jt) ? jt.GetInt32() : 0;
                        if (b == 0) continue;

                        containerSizeMap.TryGetValue(inv.IsoCode, out var sizeType);
                        occupiedMap.Add(new OccupiedEntry
                        {
                            Bay = b, Row = r, Tier = t,
                            Weight = inv.CargoWeight,
                            LengthFt = GetLengthFt(sizeType),
                            BlockedAround = inv.BlockedAround
                        });
                    }
                    catch {}
                }

                Console.WriteLine($"Occupied slots in occupiedMap: {occupiedMap.Count}");

                int bayStart = is40ftOrMore ? 2 : 1;
                int bayStep = is40ftOrMore ? 4 : 2;

                int checkedSlotsCount = 0;
                int failedStackLimit = 0;
                int failedOccupied = 0;
                int failedBelowNull = 0;
                int failedDisabled = 0;

                for (int b = bayStart; b <= block.MaxBays; b += bayStep)
                {
                    for (int r = 1; r <= block.MaxRows; r++)
                    {
                        decimal stackLimit = 100000;
                        var overrideExc = exceptions.FirstOrDefault(e =>
                            e.WeightLimitOverride.HasValue &&
                            b >= e.FromBay && b <= e.ToBay &&
                            r >= e.FromRow && r <= e.ToRow);
                        if (overrideExc != null) stackLimit = overrideExc.WeightLimitOverride.Value;

                        decimal currentStackWeight = occupiedMap.Where(x => x.Bay == b && x.Row == r).Sum(x => x.Weight);
                        if (currentStackWeight + cargoWeight > stackLimit)
                        {
                            failedStackLimit++;
                            continue;
                        }

                        for (int t = 1; t <= block.MaxTiers; t++)
                        {
                            checkedSlotsCount++;
                            bool isOccupied = occupiedMap.Any(x => x.Bay == b && x.Row == r && x.Tier == t);
                            if (isOccupied)
                            {
                                failedOccupied++;
                                continue;
                            }

                            if (t > 1)
                            {
                                var below = occupiedMap.FirstOrDefault(x => x.Bay == b && x.Row == r && x.Tier == t - 1);
                                if (below == null)
                                {
                                    failedBelowNull++;
                                    continue;
                                }

                                if (below.LengthFt > 20)
                                {
                                    // 20ft cannot be stacked on top of 40ft/45ft
                                    if (b == 1 && r == 1) Console.WriteLine($"   Bay {b} Row {r} Tier {t}: 20ft stacked on top of {below.LengthFt}ft!");
                                    continue;
                                }

                                if (below.Weight < cargoWeight * 0.8m)
                                {
                                    failedBelowNull++;
                                    continue;
                                }
                            }

                            bool isDisabled = exceptions.Any(e =>
                                e.Type == "DISABLED" &&
                                b >= e.FromBay && b <= e.ToBay &&
                                r >= e.FromRow && r <= e.ToRow &&
                                t >= e.FromTier && t <= e.ToTier);
                            if (isDisabled)
                            {
                                failedDisabled++;
                                continue;
                            }

                            Console.WriteLine($"   >>> SUCCESS SLOT: Bay: {b}, Row: {r}, Tier: {t}!");
                            goto nextBlock;
                        }
                    }
                }
                Console.WriteLine($"   Checked slots: {checkedSlotsCount}, Failed stack limit: {failedStackLimit}, Occupied: {failedOccupied}, Below null: {failedBelowNull}, Disabled: {failedDisabled}");
                nextBlock:;
            }
        }

        private static int GetLengthFt(string? sizeType)
        {
            if (string.IsNullOrEmpty(sizeType)) return 20;
            return ContainerIsoMapping.LengthMap.GetValueOrDefault(char.ToUpperInvariant(sizeType[0]), 20);
        }

        private class OccupiedEntry
        {
            public int Bay { get; set; }
            public int Row { get; set; }
            public int Tier { get; set; }
            public decimal Weight { get; set; }
            public int LengthFt { get; set; }
            public bool BlockedAround { get; set; }
        }
    }
}
