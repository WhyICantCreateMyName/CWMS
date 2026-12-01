using MQTTnet;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using System.Text.Json;
using CWMS_API.Models;
using CWMS_API.Services;
using System.Text;
using Microsoft.AspNetCore.SignalR;
using CWMS_API.Hubs;
using Microsoft.EntityFrameworkCore;

namespace CWMS_API.Services
{
    public class MqttBackgroundService : BackgroundService
    {
        private readonly ILogger<MqttBackgroundService> _logger;
        private readonly IConfiguration _configuration;
        private readonly MongoDbService _mongoService;
        private readonly IServiceScopeFactory _serviceScopeFactory;
        private readonly IotMappingService _mappingService;
        private readonly IHubContext<DriverHub> _hubContext;
        private IMqttClient? _mqttClient;
        private MqttClientOptions? _mqttOptions;

        public MqttBackgroundService(
            ILogger<MqttBackgroundService> logger,
            IConfiguration configuration,
            MongoDbService mongoService,
            IServiceScopeFactory serviceScopeFactory,
            IotMappingService mappingService,
            IHubContext<DriverHub> hubContext)
        {
            _logger = logger;
            _configuration = configuration;
            _mongoService = mongoService;
            _serviceScopeFactory = serviceScopeFactory;
            _mappingService = mappingService;
            _hubContext = hubContext;

            var factory = new MqttClientFactory();
            _mqttClient = factory.CreateMqttClient();

            var server = _configuration["MqttSettings:Server"] ?? "localhost";
            var port = int.Parse(_configuration["MqttSettings:Port"] ?? "1883");

            _mqttOptions = new MqttClientOptionsBuilder()
                .WithTcpServer(server, port)
                .WithCleanSession()
                .Build();
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            if (_mqttClient == null || _mqttOptions == null) return;

            _mqttClient.ConnectedAsync += async e =>
            {
                _logger.LogInformation("Connected to MQTT Broker");
                var factory = new MqttClientFactory();

                var climateTopic = _configuration["MqttSettings:Topic"] ?? "sensors/climate";
                var climateOptions = factory.CreateSubscribeOptionsBuilder()
                    .WithTopicFilter(f => f.WithTopic(climateTopic))
                    .Build();
                await _mqttClient.SubscribeAsync(climateOptions, stoppingToken);

                var regTopic = _configuration["MqttSettings:RegistrationTopic"] ?? "sensors/inventory/register";
                var regOptions = factory.CreateSubscribeOptionsBuilder()
                    .WithTopicFilter(f => f.WithTopic(regTopic))
                    .Build();
                await _mqttClient.SubscribeAsync(regOptions, stoppingToken);

                _logger.LogInformation($"Subscribed to topics: {climateTopic}, {regTopic}");
            };

            _mqttClient.DisconnectedAsync += async e =>
            {
                _logger.LogWarning("Disconnected from MQTT Broker. Retrying in 5 seconds...");
                await Task.Delay(5000, stoppingToken);
                try
                {
                    if (!stoppingToken.IsCancellationRequested)
                    {
                        await _mqttClient.ConnectAsync(_mqttOptions, stoppingToken);
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError($"Could not reconnect to MQTT: {ex.Message}");
                }
            };

            _mqttClient.ApplicationMessageReceivedAsync += async e =>
            {
                var topic = e.ApplicationMessage.Topic;
                var payload = Encoding.UTF8.GetString(e.ApplicationMessage.Payload);

                _logger.LogInformation($"[MQTT RECV] Topic: {topic} | Payload: {payload}");

                var climateTopic = _configuration["MqttSettings:Topic"] ?? "sensors/climate";
                var regTopic = _configuration["MqttSettings:RegistrationTopic"] ?? "sensors/inventory/register";

                try
                {
                    if (topic == climateTopic)
                    {
                        await HandleClimateMessage(payload);
                    }
                    else if (topic == regTopic)
                    {
                        await HandleRegistrationMessage(payload);
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError($"Error processing MQTT message on {topic}: {ex.Message}");
                    _logger.LogError(ex.StackTrace);
                }
            };

            try
            {
                await _mqttClient.ConnectAsync(_mqttOptions, stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError($"Initial MQTT connection failed: {ex.Message}");
            }

            while (!stoppingToken.IsCancellationRequested)
            {
                await Task.Delay(1000, stoppingToken);
            }
        }

        private async Task HandleClimateMessage(string payload)
        {
            var options = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };
            var sensorData = JsonSerializer.Deserialize<SensorData>(payload, options);

            if (sensorData != null)
            {
                sensorData.Timestamp = sensorData.Timestamp == default ? DateTime.UtcNow : sensorData.Timestamp;

                // Làm giàu dữ liệu từ Mapping Cache
                var mapping = _mappingService.GetMapping(sensorData.MacAddress);
                if (mapping != null)
                {
                    sensorData.ContainerIsoCode = mapping.ContainerIsoCode;
                    sensorData.LedgerId = mapping.LedgerId;
                }

                await _mongoService.CreateAsync(sensorData);

                using (var scope = _serviceScopeFactory.CreateScope())
                {
                    var dbContext = scope.ServiceProvider.GetRequiredService<DBContext>();
                    var device = await dbContext.IotDevices.FindAsync(sensorData.MacAddress);
                    if (device != null)
                    {
                        device.LastSeen = DateTime.UtcNow;
                        dbContext.IotDevices.Update(device);
                        await dbContext.SaveChangesAsync();

                        await _hubContext.Clients.Group("Screen_YardMap").SendAsync("YardMapUpdated", new
                        {
                            macAddress = sensorData.MacAddress,
                            containerIsoCode = device.ContainerIsoCode
                        });
                    }
                }
            }
        }

        private async Task HandleRegistrationMessage(string payload)
        {
            var options = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };
            var regData = JsonSerializer.Deserialize<IotDevice>(payload, options);

            if (regData != null)
            {
                _logger.LogInformation($"Deserialized RegData: MacAddress={regData.MacAddress}, Status={regData.Status}");
            }

            if (regData != null && !string.IsNullOrEmpty(regData.MacAddress))
            {
                using (var scope = _serviceScopeFactory.CreateScope())
                {
                    var dbContext = scope.ServiceProvider.GetRequiredService<DBContext>();
                    var existingDevice = await dbContext.IotDevices.FindAsync(regData.MacAddress);

                    if (existingDevice == null)
                    {
                        _logger.LogInformation($"Auto-registering new device: {regData.MacAddress}");
                        var newDevice = new IotDevice
                        {
                            MacAddress = regData.MacAddress,
                            DeviceName = regData.DeviceName ?? $"New Device {regData.MacAddress}",
                            Status = "AVAILABLE",
                            LastSeen = DateTime.UtcNow
                        };
                        dbContext.IotDevices.Add(newDevice);
                        await dbContext.SaveChangesAsync();
                    }
                    else
                    {
                        _logger.LogInformation($"Device already registered: {regData.MacAddress}. Updating LastSeen.");
                        existingDevice.LastSeen = DateTime.UtcNow;
                        dbContext.IotDevices.Update(existingDevice);
                        await dbContext.SaveChangesAsync();
                    }
                }
            }
        }

        public async Task SendCommandAsync(string macAddress, string command, object? data = null)
        {
            if (_mqttClient == null || !_mqttClient.IsConnected)
            {
                _logger.LogWarning("Cannot send command: MQTT Client is not connected");
                return;
            }

            var targetTopic = $"sensors/commands/{macAddress}";
            var payloadObj = new Dictionary<string, object> { { "cmd", command } };
            if (data != null)
            {
                var properties = data.GetType().GetProperties();
                foreach (var prop in properties)
                {
                    payloadObj[prop.Name.ToLower()] = prop.GetValue(data)!;
                }
            }
            
            var payload = JsonSerializer.Serialize(payloadObj);

            var message = new MqttApplicationMessageBuilder()
                .WithTopic(targetTopic)
                .WithPayload(payload)
                .WithQualityOfServiceLevel(MQTTnet.Protocol.MqttQualityOfServiceLevel.AtLeastOnce)
                .Build();

            await _mqttClient.PublishAsync(message);
            _logger.LogInformation($"Sent command [{command}] to topic: {targetTopic} | Payload: {payload}");
        }

        public override async Task StopAsync(CancellationToken cancellationToken)
        {
            if (_mqttClient != null && _mqttClient.IsConnected)
            {
                await _mqttClient.DisconnectAsync(new MqttClientDisconnectOptions(), cancellationToken);
            }
            await base.StopAsync(cancellationToken);
        }
    }
}
