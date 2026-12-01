using FirebaseAdmin;
using FirebaseAdmin.Messaging;
using Google.Apis.Auth.OAuth2;

namespace CWMS_API.Services
{
    public class NotificationService
    {
        private readonly ILogger<NotificationService> _logger;
        private readonly bool _isInitialized = false;

        public NotificationService(IConfiguration config, ILogger<NotificationService> logger)
        {
            _logger = logger;
            try
            {
                var credentialsPath = config["Firebase:ServiceAccountPath"];
                if (string.IsNullOrEmpty(credentialsPath) || !File.Exists(credentialsPath))
                {
                    _logger.LogWarning("Firebase Service Account file not found at {Path}. Notifications will be disabled.", credentialsPath);
                    return;
                }

                if (FirebaseApp.DefaultInstance == null)
                {
                    FirebaseApp.Create(new AppOptions()
                    {
                        Credential = GoogleCredential.FromFile(credentialsPath),
                    });
                }
                _isInitialized = true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to initialize Firebase Admin SDK");
            }
        }

        public async Task<bool> SendDataNotificationAsync(string deviceToken, Dictionary<string, string> data)
        {
            if (!_isInitialized)
            {
                _logger.LogWarning("Attempted to send notification but Firebase is not initialized.");
                return false;
            }

            if (string.IsNullOrEmpty(deviceToken)) return false;

            try
            {
                var message = new Message()
                {
                    Token = deviceToken,
                    Data = data,
                    // Notification payload để Android hiển thị khi app bị kill
                    Notification = new Notification()
                    {
                        Title = data.TryGetValue("title", out var title) ? title : "Driver App",
                        Body = data.TryGetValue("message", out var body) ? body : "Bạn có thông báo mới.",
                    },
                    Android = new AndroidConfig
                    {
                        Priority = Priority.High,
                        // Chỉ định channel đã tạo trên client
                        Notification = new AndroidNotification
                        {
                            ChannelId = "critical-alerts",
                            Sound = "default",
                        }
                    }
                };

                string response = await FirebaseMessaging.DefaultInstance.SendAsync(message);
                _logger.LogInformation("Successfully sent message: {Response}", response);
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error sending Firebase message to token: {Token}", deviceToken);
                return false;
            }
        }
    }
}
