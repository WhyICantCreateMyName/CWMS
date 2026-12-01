using Microsoft.AspNetCore.SignalR;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace CWMS_API.Hubs
{
    [Authorize]
    public class DriverHub : Hub
    {
        // Track online users if needed, though SignalR handles basics
        public override async Task OnConnectedAsync()
        {
            var userId = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!string.IsNullOrEmpty(userId))
            {
                // You could add to a static dictionary or group here
                await Groups.AddToGroupAsync(Context.ConnectionId, $"Driver_{userId}");
                Console.WriteLine($"[SignalR] Driver {userId} connected. ConnectionId: {Context.ConnectionId}");
            }
            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            var userId = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!string.IsNullOrEmpty(userId))
            {
                await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"Driver_{userId}");
                Console.WriteLine($"[SignalR] Driver {userId} disconnected.");
            }
            await base.OnDisconnectedAsync(exception);
        }

        public async Task JoinScreen(string screenName)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"Screen_{screenName}");
            Console.WriteLine($"[SignalR] Connection {Context.ConnectionId} joined screen {screenName}");
        }

        public async Task LeaveScreen(string screenName)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"Screen_{screenName}");
            Console.WriteLine($"[SignalR] Connection {Context.ConnectionId} left screen {screenName}");
        }

        // GPS Skeleton for future integration
        public async Task UpdateLocation(double latitude, double longitude)
        {
            var userId = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!string.IsNullOrEmpty(userId))
            {
                // For now, just broadcast to a group (e.g., dispatcher) 
                // In future, save to DB or cache
                await Clients.Group("Dispatchers").SendAsync("ReceiveDriverLocation", userId, latitude, longitude);
            }
        }
    }
}
