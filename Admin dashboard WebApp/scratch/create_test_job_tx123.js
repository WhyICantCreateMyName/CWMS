const { Client } = require('pg');
const http = require('http');

const API_BASE = 'http://localhost:5056';
const DB_CONN = 'postgresql://postgres:123456@localhost:5432/CWMS';

function makeApiRequest(options, postData) {
    return new Promise((resolve, reject) => {
        const urlObj = new URL(API_BASE + options.path);
        const reqOptions = {
            method: options.method || 'GET',
            hostname: urlObj.hostname,
            port: urlObj.port || 80,
            path: urlObj.pathname + urlObj.search,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        };

        const req = http.request(reqOptions, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                let parsed = data;
                try { parsed = JSON.parse(data); } catch (e) { }
                resolve({ statusCode: res.statusCode, headers: res.headers, data: parsed });
            });
        });

        req.on('error', reject);
        if (postData) req.write(JSON.stringify(postData));
        req.end();
    });
}

async function login(username, password) {
    const res = await makeApiRequest({
        method: 'POST',
        path: '/auth',
        headers: { 'platform': 'mobile' }
    }, { Username: username, Password: password });
    if (res.statusCode !== 200) {
        throw new Error(`Login failed for ${username}: ${JSON.stringify(res.data)}`);
    }
    return res.data.token;
}

// Function to generate ISO 6346 Container Number
function getISO6346Container(serialSuffix) {
    const prefix = 'TCHP';
    const serial = `88${serialSuffix.toString().padStart(4, '0')}`;
    const baseContainer = prefix + serial;

    const charValues = {
        A: 10, B: 12, C: 13, D: 14, E: 15, F: 16, G: 17, H: 18, I: 19,
        J: 20, K: 21, L: 23, M: 24, N: 25, O: 26, P: 27, Q: 28, R: 29,
        S: 30, T: 31, U: 32, V: 34, W: 35, X: 36, Y: 37, Z: 38
    };
    let sum = 0;
    for (let i = 0; i < 10; i++) {
        const char = baseContainer[i];
        let val = (char >= 'A' && char <= 'Z') ? charValues[char] : parseInt(char, 10);
        sum += val * Math.pow(2, i);
    }
    let checkDigit = sum % 11;
    if (checkDigit === 10) checkDigit = 0;
    return baseContainer + checkDigit;
}

async function run() {
    const dbClient = new Client({ connectionString: DB_CONN });
    try {
        await dbClient.connect();

        // 1. Get driver_id for tx123@gmail.com
        const driverRes = await dbClient.query(`
            SELECT d.driver_id, u.full_name 
            FROM drivers d 
            JOIN users u ON d.user_id = u.user_id 
            WHERE u.username = 'tx123@gmail.com' 
            LIMIT 1;
        `);
        if (driverRes.rows.length === 0) {
            throw new Error("Không tìm thấy tài xế với email tx123@gmail.com trong cơ sở dữ liệu.");
        }
        const { driver_id, full_name } = driverRes.rows[0];
        console.log(`[DEBUG] Tìm thấy tài xế: ${full_name} (ID: ${driver_id})`);

        // 2. Login dispatcher and gatekeeper to use their tokens
        const dispatcherToken = await login('pp1@123', '123456');
        const gatekeeperToken = await login('bv1@gmail.com', '123456');
        const dispatcherHeaders = { 'Authorization': `Bearer ${dispatcherToken}` };
        const gatekeeperHeaders = { 'Authorization': `Bearer ${gatekeeperToken}` };

        // 3. Find contract, yard, block
        const contractRes = await dbClient.query("SELECT contract_id FROM contracts WHERE status = 'Active' LIMIT 1");
        const yardRes = await dbClient.query("SELECT yard_id FROM yards WHERE status = 'Active' LIMIT 1");
        if (contractRes.rows.length === 0 || yardRes.rows.length === 0) {
            throw new Error("Hợp đồng hoặc bãi hoạt động không tồn tại.");
        }
        const contractId = contractRes.rows[0].contract_id;
        const yardId = yardRes.rows[0].yard_id;

        const blockRes = await dbClient.query("SELECT block_id FROM blocks WHERE yard_id = $1 AND status = 'Active' LIMIT 1", [yardId]);
        if (blockRes.rows.length === 0) {
            throw new Error("Không tìm thấy Block hoạt động nào.");
        }
        const blockId = blockRes.rows[0].block_id;

        // 4. Generate random container number
        const randomSuffix = Math.floor(1000 + Math.random() * 9000);
        const containerNo = getISO6346Container(randomSuffix);
        console.log(`[DEBUG] Đang tạo container kiểm thử: ${containerNo}`);

        // 5. Create Job Order
        const jobPayload = {
            isoCode: containerNo,
            driverId: driver_id,
            jobType: 'GATEIN',
            sizeType: '40GP',
            maxPayload: 30480,
            tareWeight: 3800,
            yardId: yardId,
            blockId: blockId,
            contractId: contractId,
            cargoWeight: 18.0,
            isReefer: false,
            startLat: 20.864,
            startLng: 106.682,
            startName: 'Cảng Hải Phòng',
            endLat: 20.868,
            endLng: 106.685,
            endName: 'Bãi dịch vụ',
            routeDistanceM: 1000
        };

        const createRes = await makeApiRequest({
            method: 'POST',
            path: '/job-order',
            headers: dispatcherHeaders
        }, jobPayload);

        if (createRes.statusCode !== 200) {
            throw new Error(`Tạo lệnh lỗi: ${JSON.stringify(createRes.data)}`);
        }

        const jobId = createRes.data.jobId;
        console.log(`[DEBUG] Đã tạo lệnh. Job ID: ${jobId}`);

        // Helper to transition state
        const transition = async (step, label, headers) => {
            const res = await makeApiRequest({
                method: 'PATCH',
                path: `/job-order/${jobId}/${step}`,
                headers: headers
            });
            if (res.statusCode === 200) {
                console.log(`   -> Trạng thái [${label}]: THÀNH CÔNG`);
                return true;
            } else {
                console.error(`   -> Trạng thái [${label}]: THẤT BẠI (${res.statusCode})`, res.data);
                return false;
            }
        };

        // Transition 1: Accept -> IN_PROGRESS
        if (await transition('accept', 'IN_PROGRESS', dispatcherHeaders)) {
            // Transition 2: Pickup -> PICKED_UP
            if (await transition('pickup', 'PICKED_UP', dispatcherHeaders)) {
                // Transition 3: Gate check -> GATE_CHECKED
                await transition('gate-check', 'GATE_CHECKED', gatekeeperHeaders);
                console.log(`\n[THÀNH CÔNG] Đã tạo lệnh mới cho tài xế tx123@gmail.com.`);
                console.log(`Container: ${containerNo}`);
                console.log(`Job ID: ${jobId}`);
                console.log(`Trạng thái hiện tại: GATE_CHECKED`);
            }
        }

    } catch (err) {
        console.error("Lỗi:", err.message);
    } finally {
        await dbClient.end();
    }
}
run();
