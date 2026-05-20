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

// 1. Chiến thuật lưu memory: Biến cục bộ giữ tọa độ mới nhất của mỗi tài xế
const latestLocations = new Map();
const driverCache = new Map(); // Cache thông tin tài xế (id -> {fullName, avatar})

// Hàm lấy thông tin tài xế từ Core API
async function getDriverInfo(userId) {
    if (driverCache.has(userId)) return driverCache.get(userId);

    try {
        console.log(`🔍 Fetching info for driver: ${userId}`);
        const response = await axios.get(`https://api.thanhcanghaiphong.online/user/${userId}/profile`);
        if (response.data) {
            console.log(`driver info: ${response.data}`);
            driverCache.set(userId, response.data);
            return response.data;
        }
    } catch (err) {
        console.error(`❌ Error fetching driver info for ${userId}:`, err.message);
    }
    return { userId, fullName: `Driver ${userId.substring(0, 5)}` };
}

// 2. Chiến thuật lưu Log: Buffer để lưu vào Mongo mỗi phút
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

// Hàm lưu log vào Mongo mỗi phút
async function flushBufferToMongo() {
    if (locationBuffer.length === 0 || !db) return;

    const dataToInsert = [...locationBuffer];
    locationBuffer = []; // Clear buffer ngay lập tức để tránh trùng lặp

    try {
        await db.collection(collectionName).insertMany(dataToInsert);
        console.log(`💾 Batched save: ${dataToInsert.length} logs saved to MongoDB.`);
    } catch (err) {
        console.error('❌ Error saving batch to Mongo:', err.message);
    }
}

// Thiết lập interval 1 phút (60000ms)
setInterval(flushBufferToMongo, 60000);



const app = express();
app.use(cors());
app.use(express.json());

app.post('/locations/:userId', async (req, res) => {
    const { userId } = req.params;
    const payload = req.body;

    if (!payload.lat || !payload.lng) {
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

    // Cập nhật biến cục bộ (Luôn là tọa độ mới nhất)
    latestLocations.set(userId, data);

    // Đưa vào buffer để lưu log định kỳ 1 phút
    locationBuffer.push({ ...data, location: { type: 'Point', coordinates: [payload.lng, payload.lat] } });

    res.json({ success: true });
});

app.get('/locations', (req, res) => {
    const locations = Array.from(latestLocations.values());
    res.json(locations);
});

app.get('/locations/:userId', (req, res) => {
    const { userId } = req.params;
    const data = latestLocations.get(userId);
    if (!data) return res.status(404).json({ message: 'Driver location not found' });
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
