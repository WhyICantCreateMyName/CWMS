const http = require('http');
const https = require('https');
const { Client } = require('pg');
const jwt = require('jsonwebtoken');

const API_BASE = 'http://localhost:5056'; // Gọi trực tiếp API local
const DB_CONN = 'postgresql://postgres:123456@localhost:5432/CWMS';

const JWT_KEY = 'fawejofij jofawjoidc io  ouw u0cx j0a9 waj iocx voijawpj90 ijxcozpv jojaw0 -0';
const JWT_ISSUER = 'CWMS_Api';
const JWT_AUDIENCE = 'CWMS_Clients';

function makeApiRequest(options, postData) {
    return new Promise((resolve, reject) => {
        const urlObj = new URL(options.url || API_BASE + options.path);
        const protocol = urlObj.protocol === 'https:' ? https : http;
        
        const reqOptions = {
            method: options.method || 'GET',
            hostname: urlObj.hostname,
            port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
            path: urlObj.pathname + urlObj.search,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        };

        const req = protocol.request(reqOptions, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                let parsed = data;
                try {
                    parsed = JSON.parse(data);
                } catch (e) {}
                resolve({ statusCode: res.statusCode, headers: res.headers, data: parsed });
            });
        });

        req.on('error', (err) => { reject(err); });

        if (postData) {
            req.write(JSON.stringify(postData));
        }
        req.end();
    });
}

async function login(username, password) {
    const res = await makeApiRequest({
        method: 'POST',
        path: '/auth',
        headers: { 'platform': 'mobile' }
    }, {
        Username: username,
        Password: password
    });
    if (res.statusCode !== 200) {
        throw new Error(`Failed to login as ${username}: ${JSON.stringify(res.data)}`);
    }
    return {
        token: res.data.token,
        driverId: res.data.user?.driverInfo?.driverId || null,
        fullName: res.data.user?.fullName
    };
}

function getISO6346Container(serialSuffix) {
    const prefix = 'TCHP';
    const serial = `99${serialSuffix.toString().padStart(4, '0')}`;
    const baseContainer = prefix + serial;
    
    const charValues = {
        A: 10, B: 12, C: 13, D: 14, E: 15, F: 16, G: 17, H: 18, I: 19,
        J: 20, K: 21, L: 23, M: 24, N: 25, O: 26, P: 27, Q: 28, R: 29,
        S: 30, T: 31, U: 32, V: 34, W: 35, X: 36, Y: 37, Z: 38
    };
    let sum = 0;
    for (let i = 0; i < 10; i++) {
        const char = baseContainer[i];
        let val = 0;
        if (char >= 'A' && char <= 'Z') {
            val = charValues[char] || 0;
        } else {
            val = parseInt(char, 10);
        }
        sum += val * Math.pow(2, i);
    }
    let checkDigit = sum % 11;
    if (checkDigit === 10) checkDigit = 0;
    
    return baseContainer + checkDigit;
}

async function run() {
    console.log('================================================================');
    console.log('    TẠO LỆNH GATE_CHECKED (CHỜ HẠ BÃI) ĐỂ KIỂM TRA SƠ ĐỒ 3D');
    console.log('================================================================\n');

    const dbClient = new Client({ connectionString: DB_CONN });
    
    try {
        await dbClient.connect();
        
        // 1. Đăng nhập
        const dispatcher = await login('pp1@123', '123456');
        const gatekeeper = await login('bv1@gmail.com', '123456');
        
        const dispatcherHeaders = { 'Authorization': `Bearer ${dispatcher.token}` };
        const gatekeeperHeaders = { 'Authorization': `Bearer ${gatekeeper.token}` };

        // 2. Lấy thông tin thực tế
        const contractRes = await dbClient.query("SELECT contract_id FROM contracts WHERE status = 'Active' LIMIT 1");
        const contractId = contractRes.rows[0]?.contract_id;
        
        const yardRes = await dbClient.query("SELECT yard_id FROM yards WHERE status = 'Active' LIMIT 1");
        const yardId = yardRes.rows[0]?.yard_id;
        
        const blockRes = await dbClient.query("SELECT block_id FROM blocks WHERE yard_id = $1 AND status = 'Active' LIMIT 1", [yardId]);
        const blockId = blockRes.rows[0]?.block_id;

        if (!contractId || !yardId || !blockId) {
            console.error('Lỗi: Thiếu dữ liệu tham chiếu (Contract/Yard/Block).');
            return;
        }

        // Tìm 3 tài xế nội bộ đang rảnh
        const freeDriversRes = await dbClient.query(`
            SELECT d.driver_id, d.full_name
            FROM drivers d
            JOIN users u ON d.user_id = u.user_id
            WHERE d.is_internal = true AND u.status = 'Active'
              AND d.driver_id NOT IN (
                SELECT DISTINCT jo.driver_id 
                FROM job_orders jo
                JOIN (
                    SELECT DISTINCT ON (job_id) job_id, status 
                    FROM job_progress 
                    ORDER BY job_id, completed_at DESC
                ) jp ON jo.job_id = jp.job_id
                WHERE jp.status IN ('PENDING', 'IN_PROGRESS', 'PICKED_UP', 'GATE_CHECKED') 
                  AND jo.driver_id IS NOT NULL
              )
            LIMIT 3
        `);
        
        const freeDrivers = freeDriversRes.rows;
        console.log(`[INFO] Tìm thấy ${freeDrivers.length} tài xế nội bộ rảnh để thực hiện lệnh.`);

        const countToCreate = 3;
        
        for (let i = 0; i < countToCreate; i++) {
            const randomSuffix = Math.floor(1000 + Math.random() * 9000);
            const containerNo = getISO6346Container(randomSuffix);
            
            let driverId = freeDrivers[i]?.driver_id || null;
            let driverName = freeDrivers[i] ? freeDrivers[i].full_name : 'Tài xế vãng lai T3';

            console.log(`\n--- Tạo lệnh ${i+1}/${countToCreate}: Container ${containerNo} ---`);
            console.log(`   Tài xế: ${driverName}`);

            // A. Khởi tạo Job
            const jobPayload = {
                isoCode: containerNo,
                driverId: driverId || undefined,
                jobType: 'GATEIN',
                sizeType: '40HC',
                maxPayload: 30480,
                tareWeight: 3800,
                yardId: yardId,
                blockId: blockId,
                contractId: contractId,
                cargoWeight: 20,
                isReefer: false,
                startLat: 20.865,
                startLng: 106.683,
                startName: 'Cảng Hải Phòng',
                endLat: 20.868,
                endLng: 106.685,
                endName: 'Bãi kiểm hóa',
                routeDistanceM: 500
            };

            const createRes = await makeApiRequest({
                method: 'POST',
                path: '/job-order',
                headers: dispatcherHeaders
            }, jobPayload);

            if (createRes.statusCode !== 200) {
                console.error(`   [THẤT BẠI] Tạo lệnh thất bại:`, createRes.data);
                continue;
            }

            const jobId = createRes.data.jobId;
            console.log(`   [OK] Đã tạo Job. ID: ${jobId}`);

            // B. Khai báo T3 nếu không có tài xế nội bộ
            if (!driverId) {
                const codeQuery = await dbClient.query("SELECT verification_code FROM job_orders WHERE job_id = $1", [jobId]);
                const verificationCode = codeQuery.rows[0]?.verification_code;
                
                const jwtToken = jwt.sign(
                    { verification_code: verificationCode },
                    JWT_KEY,
                    { issuer: JWT_ISSUER, audience: JWT_AUDIENCE, expiresIn: '1d' }
                );

                await makeApiRequest({
                    method: 'POST',
                    path: '/job-order/authorize'
                }, {
                    code: jwtToken,
                    fullName: `Tài xế T3 ${randomSuffix}`,
                    phone: `0987${randomSuffix}`,
                    idNumber: `CCCD-${randomSuffix}`,
                    licensePlate: `15C-${randomSuffix}`,
                    vehicleType: 'Tractor'
                });
                console.log(`   [OK] Đã khai báo tài xế T3.`);
            }

            // C. Accept -> Pickup -> Gate Check
            const patch = async (endpoint, stateName, headers) => {
                const res = await makeApiRequest({
                    method: 'PATCH',
                    path: `/job-order/${jobId}/${endpoint}`,
                    headers: headers
                });
                return res.statusCode === 200;
            };

            await patch('accept', 'IN_PROGRESS', dispatcherHeaders);
            await patch('pickup', 'PICKED_UP', dispatcherHeaders);
            const gateChecked = await patch('gate-check', 'GATE_CHECKED', gatekeeperHeaders);
            
            if (gateChecked) {
                const jobDetails = await dbClient.query("SELECT occupied_pos, block_id FROM job_orders WHERE job_id = $1", [jobId]);
                const pos = jobDetails.rows[0]?.occupied_pos;
                console.log(`   [THÀNH CÔNG] Lệnh đang dừng ở trạng thái GATE_CHECKED.`);
                console.log(`   Vị trí bãi chờ hạ cont:`, pos);
            }
        }

    } catch (e) {
        console.error(e);
    } finally {
        await dbClient.end();
    }
}

run();
