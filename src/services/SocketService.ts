import { HubConnection, HubConnectionBuilder, LogLevel, HubConnectionState } from '@microsoft/signalr';
import constants from '@/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';

class SocketService {
    private connection: HubConnection | null = null;
    private baseUrl: string = constants.url.api.core.production;

    async connect() {
        if (this.connection && this.connection.state !== HubConnectionState.Disconnected) {
            return;
        }

        const token = await AsyncStorage.getItem('jwt_token');
        if (!token) {
            console.log('[Socket] No token found, skipping connection');
            return;
        }

        console.log(`[Socket] Connecting to: ${this.baseUrl}/hubs/driver`);
        this.connection = new HubConnectionBuilder()
            .withUrl(`${this.baseUrl}/hubs/driver`, {
                accessTokenFactory: () => token
            })
            .withAutomaticReconnect()
            .configureLogging(LogLevel.Information)
            .build();

        // Listen for lifecycle events
        this.connection.onreconnecting((error) => {
            console.log('[Socket] Reconnecting due to error:', error);
        });

        this.connection.onreconnected((connectionId) => {
            console.log('[Socket] Reconnected. New ConnectionId:', connectionId);
        });

        this.connection.onclose((error) => {
            console.log('[Socket] Connection closed:', error);
        });

        // Hub events
        this.connection.on('RequestLocationUpdate', () => {
            console.log('[Socket] Server requested location update');
        });

        // Khi status lệnh thay đổi (từ Gatekeeper/RTG/Dispatcher)
        this.connection.on('JobStatusChanged', (payload: any) => {
            DeviceEventEmitter.emit('JOB_STATUS_CHANGED', payload);
        });

        try {
            await this.connection.start();
            console.log('[Socket] Connected successfully! ConnectionId:', this.connection.connectionId);
        } catch (err) {
            console.error('[Socket] Connection failed:', err);
            setTimeout(() => this.connect(), 5000);
        }
    }

    async disconnect() {
        if (this.connection) {
            await this.connection.stop();
            this.connection = null;
            console.log('[Socket] Disconnected');
        }
    }

    // Gửi dữ liệu GPS (chuẩn bị cho tương lai)
    async sendLocation(latitude: number, longitude: number) {
        if (this.connection && this.connection.state === HubConnectionState.Connected) {
            await this.connection.invoke('UpdateLocation', latitude, longitude);
        }
    }
}

export default new SocketService();
