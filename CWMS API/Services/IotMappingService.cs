using System.Collections.Concurrent;
using CWMS_API.Models;
using Microsoft.EntityFrameworkCore;

namespace CWMS_API.Services
{
    public class MappingInfo
    {
        public string ContainerIsoCode { get; set; } = null!;
        public Guid? LedgerId { get; set; }
    }

    public class IotMappingService
    {
        private readonly ConcurrentDictionary<string, MappingInfo> _deviceMappings = new();
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<IotMappingService> _logger;

        public IotMappingService(IServiceScopeFactory scopeFactory, ILogger<IotMappingService> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
            InitializeCache();
        }

        private void InitializeCache()
        {
            try
            {
                using (var scope = _scopeFactory.CreateScope())
                {
                    var dbContext = scope.ServiceProvider.GetRequiredService<DBContext>();
                    var devicesWithContainers = dbContext.IotDevices
                        .Where(d => !string.IsNullOrEmpty(d.ContainerIsoCode))
                        .ToList();

                    foreach (var device in devicesWithContainers)
                    {
                        var ledger = dbContext.InventoryLedgers
                            .Where(l => l.IsoCode == device.ContainerIsoCode && l.GateOutTime == null)
                            .OrderByDescending(l => l.GateInTime)
                            .FirstOrDefault();

                        _deviceMappings[device.MacAddress] = new MappingInfo
                        {
                            ContainerIsoCode = device.ContainerIsoCode!,
                            LedgerId = ledger?.LedgerId
                        };
                    }
                }
                _logger.LogInformation($"Initialized IoT Mapping Cache with {_deviceMappings.Count} active mappings.");
            }
            catch (Exception ex)
            {
                _logger.LogError($"Error initializing IoT Mapping Cache: {ex.Message}");
            }
        }

        public void UpdateMapping(string macAddress, string? containerIsoCode)
        {
            if (string.IsNullOrEmpty(containerIsoCode))
            {
                _deviceMappings.TryRemove(macAddress, out _);
            }
            else
            {
                using (var scope = _scopeFactory.CreateScope())
                {
                    var dbContext = scope.ServiceProvider.GetRequiredService<DBContext>();
                    var ledger = dbContext.InventoryLedgers
                        .Where(l => l.IsoCode == containerIsoCode && l.GateOutTime == null)
                        .OrderByDescending(l => l.GateInTime)
                        .FirstOrDefault();

                    _deviceMappings[macAddress] = new MappingInfo
                    {
                        ContainerIsoCode = containerIsoCode,
                        LedgerId = ledger?.LedgerId
                    };
                }
            }
        }

        public MappingInfo? GetMapping(string macAddress)
        {
            _deviceMappings.TryGetValue(macAddress, out var info);
            return info;
        }
    }
}
