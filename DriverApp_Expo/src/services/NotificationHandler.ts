import * as Notifications from 'expo-notifications';
import { DeviceEventEmitter, Platform } from 'react-native';

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: false,
        shouldShowBanner: false,
        shouldShowList: false,
        shouldPlaySound: false,
        shouldSetBadge: false,
    }),
});

export const setupNotificationHandler = async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
        console.warn('[Notification] Permission denied');
        return;
    }

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('critical-alerts', {
            name: 'Critical Alerts (New Jobs)',
            importance: Notifications.AndroidImportance.MAX,
            sound: 'default',
            vibrationPattern: [0, 250, 250, 250],
        });
    }

    const foregroundSub = Notifications.addNotificationReceivedListener((notification) => {
        const data = notification.request.content.data;
        console.log('[Notification] Foreground received:', data);
        DeviceEventEmitter.emit('NEW_JOB_RECEIVED', data);
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data;
        console.log('[Notification] User tapped notification:', data);
        DeviceEventEmitter.emit('NEW_JOB_RECEIVED', data);
    });

    return () => {
        foregroundSub.remove();
        responseSub.remove();
    };
};

export const getDeviceToken = async (): Promise<string | null> => {
    try {
        // Dùng raw FCM token vì backend dùng Firebase Admin SDK gọi FCM trực tiếp
        const token = await Notifications.getDevicePushTokenAsync();
        return token.data;
    } catch (e) {
        console.error('[Notification] Failed to get device token:', e);
        return null;
    }
};

export const displayLocalNotification = async (title: string, body: string, data?: Record<string, unknown>) => {
    await Notifications.scheduleNotificationAsync({
        content: {
            title,
            body,
            data: data ?? {},
            sound: 'default',
            priority: Notifications.AndroidNotificationPriority.MAX,
        },
        trigger: null,
    });
};
