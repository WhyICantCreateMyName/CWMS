import axios from 'axios';

const TRACKER_BASE_URL = 'https://tracker.thanhcanghaiphong.online';

interface LocationPayload {
    lat: number;
    lng: number;
    jobId: string;
    speed?: number;
    heading?: number;
}

class LocationService {
    private userId: string | null = null;

    setUser(userId: string) {
        this.userId = userId;
    }

    async publishLocation(data: LocationPayload) {
        if (!this.userId) {
            console.warn('[Location] userId not set, skipping publish');
            return;
        }

        try {
            await axios.post(`${TRACKER_BASE_URL}/locations/${this.userId}`, {
                ...data,
                timestamp: new Date().toISOString()
            });
        } catch (err: any) {
            if (err.response) {
                console.error('[Location] Response error status:', err.response.status);
                console.error('[Location] Response error data:', err.response.data);
            } else if (err.request) {
                console.error('[Location] Request failed. Request details:', JSON.stringify(err.request));
            } else {
                console.error('[Location] Error message:', err.message);
            }
        }
    }

    disconnect() {
    }
}

export default new LocationService();
