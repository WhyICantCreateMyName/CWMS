require('dotenv').config();
const mqtt = require('mqtt');
const { MongoClient } = require('mongodb');
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const mqttUrl = process.env.MQTT_BROKER || 'mqtt://localhost:1883';
const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017';
const coreApiUrl = process.env.CORE_API_URL || 'https://localhost:7264';
const dbName = process.env.MONGO_DB || 'CWMS_IoT';
const collectionName = process.env.MONGO_COLLECTION || 'driver_coordinates';
const port = process.env.PORT || 4000;

let db;
let client;

const latestLocations = new Map();
const driverCache = new Map();

async function getDriverInfo(userId) {
    if (driverCache.has(userId)) return driverCache.get(userId);

    try {
        console.log(`🔍 Fetching info for driver: ${userId}`);
        const response = await axios.get(`https://api.thanhcanghaiphong.online/user/${userId}/profile`);
        if (response.data) {
            console.log(`driver info: ${JSON.stringify(response.data)}`);
            driverCache.set(userId, response.data);
            return response.data;
        }
    } catch (err) {
        console.error(`❌ Error fetching driver info for ${userId}:`, err.message);
    }
    return { userId, fullName: `Driver ${userId.substring(0, 5)}` };
}

let locationBuffer = [];

async function initMongo() {
    try {
        const mongoClient = new MongoClient(mongoUri);
        await mongoClient.connect();
        console.log('✅ Connected to MongoDB');
        db = mongoClient.db(dbName);

        await db.collection(collectionName).createIndex({ userId: 1 });
        await db.collection(collectionName).createIndex({ timestamp: -1 });
    } catch (err) {
        console.error('❌ MongoDB Connection Error:', err);
    }
}

async function flushBufferToMongo() {
    if (locationBuffer.length === 0 || !db) return;

    const dataToInsert = [...locationBuffer];
    locationBuffer = [];

    try {
        await db.collection(collectionName).insertMany(dataToInsert);
        console.log(`💾 Batched save: ${dataToInsert.length} logs saved to MongoDB.`);
    } catch (err) {
        console.error('❌ Error saving batch to Mongo:', err.message);
    }
}

setInterval(flushBufferToMongo, 60000);

const app = express();
app.use(cors());
app.use(express.json());

app.post('/locations/:userId', async (req, res) => {
    const { userId } = req.params;
    const payload = req.body;

    if (!payload.lat || !payload.lng) {
        console.warn(`⚠️ [BAD REQUEST] Missing lat/lng for user ${userId}:`, payload);
        return res.status(400).json({ message: 'lat and lng are required' });
    }

    const driverInfo = await getDriverInfo(userId);

    const data = {
        userId,
        fullName: driverInfo.fullName,
        jobId: payload.jobId,
        lat: payload.lat,
        lng: payload.lng,
        speed: payload.speed || 0,
        heading: payload.heading || 0,
        timestamp: payload.timestamp ? new Date(payload.timestamp) : new Date(),
        receivedAt: new Date()
    };

    console.log(`📍 [NEW LOCATION] Driver: ${userId} (${driverInfo.fullName}) | Lat: ${payload.lat}, Lng: ${payload.lng} | Speed: ${payload.speed || 0} km/h | JobId: ${payload.jobId || 'N/A'}`);

    latestLocations.set(userId, data);

    locationBuffer.push({ ...data, location: { type: 'Point', coordinates: [payload.lng, payload.lat] } });

    res.json({ success: true });
});

app.get('/locations', (req, res) => {
    const locations = Array.from(latestLocations.values());
    console.log(`📋 [GET LOCATIONS] Returning ${locations.length} active locations:`, JSON.stringify(locations, null, 2));
    res.json(locations);
});

app.get('/locations/:userId', (req, res) => {
    const { userId } = req.params;
    const data = latestLocations.get(userId);
    if (!data) {
        console.log(`🔍 [GET SINGLE LOCATION] Driver ${userId} not found in cache.`);
        return res.status(404).json({ message: 'Driver location not found' });
    }
    console.log(`🔍 [GET SINGLE LOCATION] Returning location for driver ${userId}:`, data);
    res.json(data);
});

app.get("/health", (req, res) => {
    res.json({ status: "Healthy", timestamp: new Date() });
});

app.listen(port, () => {
    console.log(`🚀 HTTP Server running on port ${port}`);
    console.log(`🔗 Endpoint: http://localhost:${port}/locations`);
});

(async () => {
    await initMongo();
})();
