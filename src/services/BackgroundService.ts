import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import LocationService from '@/services/MqttService';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKGROUND_LOCATION_TASK = 'background-location-task';

TaskManager.defineTask(BACKGROUND_LOCATION_TASK, async ({ data, error }: any) => {
    if (error) {
        console.error('[Background] Task error:', error);
        return BackgroundFetch.BackgroundFetchResult.Failed;
    }

    if (data) {
        const { locations } = data as Location.LocationTaskOptions & { locations: Location.LocationObject[] };
        const location = locations?.[0];
        if (location) {
            const { latitude, longitude, speed, heading } = location.coords;

            const userId = await AsyncStorage.getItem('user_id');
            const jobId = await AsyncStorage.getItem('active_job_id');

            if (userId && jobId) {
                // console.log(`[Background] Sending location: ${latitude}, ${longitude} for Job: ${jobId}`);
                LocationService.setUser(userId);
                await LocationService.publishLocation({
                    lat: latitude,
                    lng: longitude,
                    jobId,
                    speed: speed ?? 0,
                    heading: heading ?? 0
                });
            } else {
                console.warn('[Background] Missing userId or jobId in Storage', { userId, jobId });
            }
        }
    }

    return BackgroundFetch.BackgroundFetchResult.NewData;
});

export const startBackgroundService = async (userId?: string | null, jobId?: string | null) => {
    if (!userId || !jobId) return;

    try {
        await AsyncStorage.setItem('user_id', userId);
        await AsyncStorage.setItem('active_job_id', jobId);

        const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
        if (fgStatus !== 'granted') return;

        const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
        if (bgStatus !== 'granted') {
            console.warn('[Background] Background location permission denied');
        }

        // Pre-set userId so first publish works immediately
        LocationService.setUser(userId);

        const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_LOCATION_TASK);
        if (isRegistered) {
            await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
        }

        await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, {
            accuracy: Location.Accuracy.High,
            timeInterval: 5000, //second
            distanceInterval: 0, //meter, temporary set to 0 for test
            showsBackgroundLocationIndicator: true,
            foregroundService: {
                notificationTitle: 'CWMS Driver Tracking',
                notificationBody: 'Đang gửi tọa độ vận chuyển về hệ thống...',
                notificationColor: '#f97316',
            },
        });

        console.log('[Background] HTTP Location service started');
    } catch (e) {
        console.error('[Background] Error starting service:', e);
    }
};

export const stopBackgroundService = async () => {
    try {
        const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_LOCATION_TASK);
        if (isRegistered) {
            await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
            console.log('[Background] Location service stopped');
        }
        await AsyncStorage.removeItem('active_job_id');
    } catch (e) {
        console.error('[Background] Error stopping service:', e);
    }
};
