import { HubConnection, HubConnectionBuilder, LogLevel, HubConnectionState } from '@microsoft/signalr';
import constants from '@/constants';

class SocketService {
    private connection: HubConnection | null = null;
    private baseUrl: string = constants.url.api.core.local; // Using local for now as per axios.ts

    async connect() {
        if (this.connection) {
            if (this.connection.state === HubConnectionState.Connected) return;
            if (this.connection.state === HubConnectionState.Connecting || this.connection.state === HubConnectionState.Reconnecting) {
                // Wait for connection to be established
                while ((this.connection.state as HubConnectionState) !== HubConnectionState.Connected) {
                    await new Promise(resolve => setTimeout(resolve, 100));
                }
                return;
            }
        }

        this.connection = new HubConnectionBuilder()
            .withUrl(`${this.baseUrl}/hubs/driver`, {
                // SignalR will automatically send cookies if on same domain
                withCredentials: true 
            })
            .withAutomaticReconnect()
            .configureLogging(LogLevel.Information)
            .build();

        try {
            await this.connection.start();
            console.log('[Socket] Connected to DriverHub');
        } catch (err) {
            console.error('[Socket] Connection error:', err);
            // Retry after 5s
            setTimeout(() => this.connect(), 5000);
        }
    }

    private async ensureConnected() {
        if (!this.connection || this.connection.state === HubConnectionState.Disconnected) {
            await this.connect();
        }
        
        // Polling wait if connecting
        while ((this.connection?.state as HubConnectionState) === HubConnectionState.Connecting) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
    }

    async disconnect() {
        if (this.connection) {
            await this.connection.stop();
            this.connection = null;
            console.log('[Socket] Disconnected');
        }
    }

    async joinScreen(screenName: string) {
        await this.ensureConnected();
        if (this.connection && this.connection.state === HubConnectionState.Connected) {
            await this.connection.invoke('JoinScreen', screenName);
            console.log(`[Socket] Joined screen: ${screenName}`);
        }
    }

    async leaveScreen(screenName: string) {
        if (this.connection && this.connection.state === HubConnectionState.Connected) {
            await this.connection.invoke('LeaveScreen', screenName);
            console.log(`[Socket] Left screen: ${screenName}`);
        }
    }

    on(eventName: string, callback: (...args: any[]) => void) {
        if (this.connection) {
            this.connection.on(eventName, callback);
        }
    }

    off(eventName: string) {
        if (this.connection) {
            this.connection.off(eventName);
        }
    }
}

const socketService = new SocketService();
export default socketService;
