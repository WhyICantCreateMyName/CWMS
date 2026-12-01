import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '@/types';
import axios from '@/services/axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { startBackgroundService, stopBackgroundService } from '@/services/BackgroundService';
import SocketService from '@/services/SocketService';
import { getDeviceToken } from '@/services/NotificationHandler';

interface AuthContextType {
    user: User | null;
    token: string | null;
    deviceToken: string | null;
    Login: (user: User, token: string) => Promise<void>;
    Logout: () => Promise<void>;
    loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [deviceToken, setDeviceToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadStorageData = async () => {
            try {
                const storedUser = await AsyncStorage.getItem('user_data');
                const storedToken = await AsyncStorage.getItem('jwt_token');

                if (storedUser && storedToken) {
                    const userData = JSON.parse(storedUser);
                    setUser(userData);
                    setToken(storedToken);
                    axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;

                    // Khởi động lại background & socket nếu đã đăng nhập trước đó
                    await startBackgroundService();
                    await SocketService.connect();
                }

                // Lấy device token cho push notification
                const dt = await getDeviceToken();
                setDeviceToken(dt);
            } catch (e) {
                console.error('Failed to load storage data', e);
            } finally {
                setLoading(false);
            }
        };

        loadStorageData();
    }, []);

    const Login = async (userData: User, userToken: string) => {
        try {
            setUser(userData);
            setToken(userToken);
            axios.defaults.headers.common['Authorization'] = `Bearer ${userToken}`;

            await AsyncStorage.setItem('user_data', JSON.stringify(userData));
            await AsyncStorage.setItem('jwt_token', userToken);

            // Khởi động background service và kết nối socket
            await startBackgroundService();
            await SocketService.connect();
        } catch (e) {
            console.error('Failed to save auth data', e);
        }
    };

    const Logout = async () => {
        try {
            setUser(null);
            setToken(null);
            delete axios.defaults.headers.common['Authorization'];

            await AsyncStorage.removeItem('user_data');
            await AsyncStorage.removeItem('jwt_token');

            // Dừng background service
            await stopBackgroundService();
            SocketService.disconnect();
        } catch (e) {
            console.error('Failed to clear auth data', e);
        }
    };

    return (
        <AuthContext.Provider value={{ user, token, deviceToken, Login, Logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuthContext = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuthContext must be used within an AuthProvider');
    }
    return context;
};
