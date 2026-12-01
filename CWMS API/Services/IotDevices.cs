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
    public class IotDevices
    {
        private readonly DBContext _context;
        private readonly MqttBackgroundService _mqttService;
        private readonly IotMappingService _mappingService;
        private readonly MongoDbService _mongoService;
        private readonly int _maxLimit;

        public IotDevices(
            DBContext context,
            MqttBackgroundService mqttService,
            IotMappingService mappingService,
            MongoDbService mongoService,
            IConfiguration config)
        {
            _context = context;
            _mqttService = mqttService;
            _mappingService = mappingService;
            _mongoService = mongoService;
            _maxLimit = config.GetValue<int>("Rule:Pagination:MaxLimit", 50);
        }

        public async Task<(int total, List<IotDevice> items)> GetIotDevicesAsync(int page, int limit, string? keyword, string? status)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 10;
            if (limit > _maxLimit) limit = _maxLimit;

            var query = _context.IotDevices.AsQueryable();

            if (!string.IsNullOrEmpty(keyword))
            {
                query = query.Where(d =>
                    EF.Functions.ILike(EF.Functions.Unaccent(d.MacAddress), "%" + EF.Functions.Unaccent(keyword) + "%") ||
                    (d.DeviceName != null && EF.Functions.ILike(EF.Functions.Unaccent(d.DeviceName), "%" + EF.Functions.Unaccent(keyword) + "%"))
                );
            }

            if (!string.IsNullOrEmpty(status))
            {
                query = query.Where(d => d.Status == status);
            }

            var total = await query.CountAsync();
            var items = await query
                .OrderBy(d => d.MacAddress)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            return (total, items);
        }

        public async Task<IEnumerable<object>> GetStatusAsync()
        {
            var devices = await _context.IotDevices
                .Where(d => !string.IsNullOrEmpty(d.ContainerIsoCode))
                .ToListAsync();

            var latestTelemetry = await _mongoService.GetLatestForEachDeviceAsync();
            var telemetryMap = latestTelemetry
                .Where(t => !string.IsNullOrEmpty(t.MacAddress))
                .ToDictionary(t => t.MacAddress);

            var isoCodes = devices.Select(d => d.ContainerIsoCode).ToList();
            var ledgers = await _context.InventoryLedgers
                .Include(l => l.Type)
                .Include(l => l.LedgerDetails)
                    .ThenInclude(d => d.Block)
                .Where(l => l.GateOutTime == null && isoCodes.Contains(l.IsoCode))
                .ToListAsync();

            var ledgerMap = ledgers
                .Where(l => !string.IsNullOrEmpty(l.IsoCode))
                .ToDictionary(l => l.IsoCode!);

            var result = devices.Select(d =>
            {
                var telemetry = telemetryMap.GetValueOrDefault(d.MacAddress);

                InventoryLedger? ledger = null;
                if (telemetry?.LedgerId != null)
                {
                    ledger = ledgers.FirstOrDefault(l => l.LedgerId == telemetry.LedgerId);
                }

                if (ledger == null)
                {
                    ledger = ledgerMap.GetValueOrDefault(d.ContainerIsoCode!);
                }

                var threshold = ledger?.Type;

                bool isWarning = false;
                string warningMessage = "";

                if (telemetry != null && threshold != null)
                {
                    if (threshold.MinTemperature.HasValue && (decimal)telemetry.Temperature < threshold.MinTemperature.Value)
                    {
                        isWarning = true;
                        warningMessage += $"Nhiệt độ thấp ({telemetry.Temperature}°C < {threshold.MinTemperature.Value}°C). ";
                    }
                    if (threshold.MaxTemperature.HasValue && (decimal)telemetry.Temperature > threshold.MaxTemperature.Value)
                    {
                        isWarning = true;
                        warningMessage += $"Nhiệt độ cao ({telemetry.Temperature}°C > {threshold.MaxTemperature.Value}°C). ";
                    }
                    if (threshold.MinHumidity.HasValue && (decimal)telemetry.Humidity < threshold.MinHumidity.Value)
                    {
                        isWarning = true;
                        warningMessage += $"Độ ẩm thấp ({telemetry.Humidity}% < {threshold.MinHumidity.Value}%). ";
                    }
                    if (threshold.MaxHumidity.HasValue && (decimal)telemetry.Humidity > threshold.MaxHumidity.Value)
                    {
                        isWarning = true;
                        warningMessage += $"Độ ẩm cao ({telemetry.Humidity}% > {threshold.MaxHumidity.Value}%). ";
                    }
                }

                return new
                {
                    d.MacAddress,
                    d.ContainerIsoCode,
                    LedgerId = ledger?.LedgerId,
                    Temperature = telemetry?.Temperature,
                    Humidity = telemetry?.Humidity,
                    Timestamp = telemetry?.Timestamp,
                    IsWarning = isWarning,
                    WarningMessage = warningMessage.Trim(),
                    BlockId = ledger?.BlockId,
                    YardId = ledger?.YardId,
                    BlockName = ledger?.Block?.BlockName,
                    OccupiedPos = ledger?.OccupiedPos,
                    Threshold = threshold == null ? null : new
                    {
                        threshold.MinTemperature,
                        threshold.MaxTemperature,
                        threshold.MinHumidity,
                        threshold.MaxHumidity
                    }
                };
            });

            return result;
        }

        public async Task<IotDevice> PairAsync(string macAddress, string? containerIsoCode)
        {
            var device = await _context.IotDevices.FindAsync(macAddress);
            if (device == null)
            {
                throw new AppException("Không tìm thấy thiết bị.", System.Net.HttpStatusCode.NotFound);
            }

            if (!string.IsNullOrEmpty(containerIsoCode))
            {
                var containerExists = await _context.Containers.AnyAsync(c => c.IsoCode == containerIsoCode);
                if (!containerExists)
                {
                    throw new AppException("Không tìm thấy Container.", System.Net.HttpStatusCode.NotFound);
                }
            }

            device.ContainerIsoCode = string.IsNullOrEmpty(containerIsoCode) ? null : containerIsoCode;
            device.Status = string.IsNullOrEmpty(containerIsoCode) ? "AVAILABLE" : "IN_USE";

            await _context.SaveChangesAsync();

            _mappingService.UpdateMapping(device.MacAddress, device.ContainerIsoCode);

            return device;
        }

        public async Task<IotDevice> GetIotDeviceAsync(string macAddress)
        {
            var device = await _context.IotDevices.FindAsync(macAddress);
            if (device == null)
            {
                throw new AppException("Không tìm thấy thiết bị.", System.Net.HttpStatusCode.NotFound);
            }
            return device;
        }

        public async Task<IotDevice> CreateIotDeviceAsync(IotDevice device)
        {
            device.Status = "AVAILABLE";
            device.LastSeen = DateTime.UtcNow;

            _context.IotDevices.Add(device);
            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                if (IotDeviceExists(device.MacAddress))
                {
                    throw new AppException("Thiết bị này đã tồn tại.", System.Net.HttpStatusCode.Conflict);
                }
                else
                {
                    throw;
                }
            }
            return device;
        }

        public async Task<IotDevice> UpdateIotDeviceAsync(string macAddress, string? deviceName, string? status, string? containerIsoCode)
        {
            var device = await _context.IotDevices.FindAsync(macAddress);
            if (device == null)
            {
                throw new AppException("Không tìm thấy thiết bị.", System.Net.HttpStatusCode.NotFound);
            }

            if (deviceName != null) device.DeviceName = deviceName;
            if (status != null) device.Status = status;

            if (containerIsoCode != null)
            {
                device.ContainerIsoCode = containerIsoCode == "" ? null : containerIsoCode;
                _mappingService.UpdateMapping(device.MacAddress, device.ContainerIsoCode);
            }

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!IotDeviceExists(macAddress))
                {
                    throw new AppException("Không tìm thấy thiết bị.", System.Net.HttpStatusCode.NotFound);
                }
                else
                {
                    throw;
                }
            }

            return device;
        }

        public async Task DeleteIotDeviceAsync(string macAddress)
        {
            var device = await _context.IotDevices.FindAsync(macAddress);
            if (device == null)
            {
                throw new AppException("Không tìm thấy thiết bị.", System.Net.HttpStatusCode.NotFound);
            }

            _context.IotDevices.Remove(device);
            await _context.SaveChangesAsync();
        }

        public async Task WakeAsync(string macAddress)
        {
            await _mqttService.SendCommandAsync(macAddress, "WAKE");
        }

        public async Task SleepAsync(string macAddress)
        {
            await _mqttService.SendCommandAsync(macAddress, "SLEEP");
        }

        public async Task IdentifyAsync(string macAddress)
        {
            await _mqttService.SendCommandAsync(macAddress, "IDENTIFY");
        }

        public async Task UpdateFirmwareAsync(string fileUrl, List<string> macAddresses)
        {
            foreach (var mac in macAddresses)
            {
                await _mqttService.SendCommandAsync(mac, "UPDATE", new { url = fileUrl });
            }
        }

        private bool IotDeviceExists(string macAddress)
        {
            return _context.IotDevices.Any(e => e.MacAddress == macAddress);
        }
    }
}
