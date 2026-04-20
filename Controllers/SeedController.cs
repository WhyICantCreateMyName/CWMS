using CWMS_API.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;

namespace CWMS_API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SeedController : ControllerBase
    {
        private readonly DBContext _context;

        public SeedController(DBContext context)
        {
            _context = context;
        }

        [HttpGet("roles")]
        public async Task<IActionResult> GetRoles()
        {
            var roles = await _context.Roles.ToListAsync();
            return Ok(roles);
        }

        [HttpGet("all")]
        public async Task<IActionResult> SeedAll()
        {
            try
            {
                // 0. Database Schema Update (Raw SQL)
                await _context.Database.ExecuteSqlRawAsync("ALTER TABLE blocks ADD COLUMN IF NOT EXISTS preferred_size_teu DECIMAL(5,2) DEFAULT 1.0;");
                await _context.Database.ExecuteSqlRawAsync("UPDATE blocks SET preferred_size_teu = 2.25 WHERE block_name ILIKE '%45%';");
                await _context.Database.ExecuteSqlRawAsync("UPDATE blocks SET preferred_size_teu = 1.0 WHERE preferred_size_teu IS NULL;");

                // 1. Ensure Prerequisites
                var driver = await _context.Users.Include(u => u.Role).FirstOrDefaultAsync(u => u.Role.RoleName == "Driver");
                var vehicle = await _context.Vehicles.FirstOrDefaultAsync();
                var block = await _context.Blocks.FirstOrDefaultAsync();
                var contract = await _context.Contracts.FirstOrDefaultAsync();
                var cargoType = await _context.CargoTypes.FirstOrDefaultAsync();

                if (driver == null || vehicle == null || block == null || contract == null || cargoType == null)
                {
                    return BadRequest(new { 
                        message = "Prerequisites missing. Please ensure at least one Driver, Vehicle, Block, Contract, and CargoType exist in the database.",
                        details = new { driver = driver != null, vehicle = vehicle != null, block = block != null, contract = contract != null, cargoType = cargoType != null }
                    });
                }

                var random = new Random();
                var sizeTypes = new[] { "20G1", "40HC", "45G1" };
                var states = new[] { "Stacking", "Flat", "InTransit" };
                var jobTypes = new[] { "GateIn", "GateOut", "InternalMove" };
                var statuses = new[] { "Pending", "InProgress", "Completed" };

                // 2. Seed 100 Containers
                var newContainers = new List<Container>();
                for (int i = 0; i < 100; i++)
                {
                    var iso = $"SEED{random.Next(1000000, 9999999)}";
                    if (!newContainers.Any(c => c.IsoCode == iso) && !await _context.Containers.AnyAsync(c => c.IsoCode == iso))
                    {
                        newContainers.Add(new Container
                        {
                            IsoCode = iso,
                            SizeType = sizeTypes[random.Next(sizeTypes.Length)],
                            MaxPayload = 30000 + random.Next(-2000, 2000),
                            TareWeight = 2200 + random.Next(-200, 200),
                            Status = "Available",
                            State = states[random.Next(states.Length)]
                        });
                    }
                }
                _context.Containers.AddRange(newContainers);
                await _context.SaveChangesAsync();

                // 3. Seed 20 Job Orders
                var newJobs = new List<JobOrder>();
                for (int i = 0; i < 20; i++)
                {
                    var targetContainer = newContainers[random.Next(newContainers.Count)];
                    newJobs.Add(new JobOrder
                    {
                        JobId = Guid.NewGuid(),
                        IsoCode = targetContainer.IsoCode,
                        JobType = jobTypes[random.Next(jobTypes.Length)],
                        Status = statuses[random.Next(statuses.Length)],
                        DriverId = driver.UserId,
                        VehicleId = vehicle.VehicleId,
                    });
                }
                _context.JobOrders.AddRange(newJobs);

                // 4. Seed 200 Inventory Ledgers
                var newLedgers = new List<InventoryLedger>();
                for (int i = 0; i < 200; i++)
                {
                    var targetContainer = newContainers[random.Next(newContainers.Count)];
                    newLedgers.Add(new InventoryLedger
                    {
                        LedgerId = Guid.NewGuid(),
                        IsoCode = targetContainer.IsoCode,
                        BlockId = block.BlockId,
                        ContractId = contract.ContractId,
                        TypeId = cargoType.TypeId,
                        CargoWeight = random.Next(5, 25),
                        GateInTime = DateTime.UtcNow.AddDays(-random.Next(1, 30)),
                        Status = "In Yard"
                    });
                }
                _context.InventoryLedgers.AddRange(newLedgers);

                await _context.SaveChangesAsync();

                return Ok(new
                {
                    message = "Seed successful",
                    containersCreated = newContainers.Count,
                    jobOrdersCreated = newJobs.Count,
                    inventoryLedgersCreated = newLedgers.Count
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error during seed", details = ex.Message, inner = ex.InnerException?.Message });
            }
        }
    }
}
