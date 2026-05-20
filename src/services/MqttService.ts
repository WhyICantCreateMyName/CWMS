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
            const response = await fetch(`${TRACKER_BASE_URL}/locations/${this.userId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...data,
                    timestamp: new Date().toISOString()
                })
            });

            if (!response.ok) {
                // console.warn(`[Location] Server returned ${response.status}`);
            } else {
                // console.log(`[Location] 🚀 Sent → Lat: ${data.lat}, Lng: ${data.lng}`);
            }
        } catch (err: any) {
            console.error('[Location] POST error:', err?.message ?? err);
        }
    }

    disconnect() {
        // No-op, kept for API compatibility with BackgroundService
    }
}

export default new LocationService();
