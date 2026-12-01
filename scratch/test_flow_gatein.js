const http = require('http');
const https = require('https');
const { Client } = require('pg');
const jwt = require('jsonwebtoken');

// Config configurations
const API_BASE = 'http://localhost:5056'; // Port từ dự án .NET API
const DB_CONN = 'postgresql://postgres:123456@localhost:5432/CWMS';

// JWT settings từ appsettings.json dùng để ký token cho tài xế T3
const JWT_KEY = 'fawejofij jofawjoidc io  ouw u0cx j0a9 waj iocx voijawpj90 ijxcozpv jojaw0 -0';
const JWT_ISSUER = 'CWMS_Api';
const JWT_AUDIENCE = 'CWMS_Clients';

// Helper gửi API request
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

// Đăng nhập API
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
        throw new Error(`Đăng nhập thất bại: ${username}: ${JSON.stringify(res.data)}`);
    }
    return {
        token: res.data.token,
        driverId: res.data.user?.driverInfo?.driverId || null,
        fullName: res.data.user?.fullName
    };
}

// Hàm tính Check Digit theo chuẩn ISO 6346
function getISO6346Container(serialSuffix) {
    const prefix = 'TCHP'; // Mã tiền tố
    const serial = `88${serialSuffix.toString().padStart(4, '0')}`; // Số serial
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

// Tạo JWT Token cho tài xế T3
function generateJobOrderJwt(verificationCode) {
    return jwt.sign(
        { verification_code: verificationCode },
        JWT_KEY,
        {
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE,
            expiresIn: '7d'
        }
    );
}

// Biển số ngẫu nhiên cho tài xế T3
function generateRandomLicensePlate() {
    const provinceCodes = ['15', '29', '30', '31'];
    const province = provinceCodes[Math.floor(Math.random() * provinceCodes.length)];
    const letter = String.fromCharCode(65 + Math.floor(Math.random() * 26));
    const numbers = Math.floor(10000 + Math.random() * 90000);
    return `${province}${letter}-${numbers}`;
}

async function run() {
    console.log('================================================================');
    console.log('  MÔ PHỎNG NHẬP BÃI (GATEIN) 2 CONTAINER LẠNH - HÀNG THỊT BÒ');
    console.log('================================================================\n');

    const dbClient = new Client({ connectionString: DB_CONN });
    
    try {
        console.log('[DEBUG] Đang kết nối tới cơ sở dữ liệu PostgreSQL...');
        await dbClient.connect();
        console.log('[DEBUG] Kết nối CSDL thành công.\n');

        // 1. Đăng nhập các tài khoản vận hành
        console.log('[DEBUG] Bước 1: Đăng nhập tài khoản vận hành qua API...');
        const dispatcher = await login('pp1@123', '123456');
        const gatekeeper = await login('bv1@gmail.com', '123456');
        const admin = await login('khanh8a1vts', '123456');
        console.log(`   -> Đăng nhập thành công. Dispatcher: ${dispatcher.fullName}`);

        const dispatcherHeaders = { 'Authorization': `Bearer ${dispatcher.token}` };
        const gatekeeperHeaders = { 'Authorization': `Bearer ${gatekeeper.token}` };
        const adminHeaders = { 'Authorization': `Bearer ${admin.token}` };

        // 2. Kiểm tra/Tạo loại hàng "Thịt bò" (Beef)
        console.log('\n[DEBUG] Bước 2: Kiểm tra/Tạo loại hàng "Thịt bò" trong CSDL...');
        let typeId;
        const checkType = await dbClient.query("SELECT type_id FROM cargo_types WHERE type = 'Thịt bò' LIMIT 1");
        if (checkType.rows.length > 0) {
            typeId = checkType.rows[0].type_id;
            console.log(`   [CSDL] Đã tìm thấy loại hàng 'Thịt bò' (ID: ${typeId})`);
        } else {
            const insertType = await dbClient.query(
                "INSERT INTO cargo_types (type, min_temperature, max_temperature, min_humidity, max_humidity, status) VALUES ('Thịt bò', -25.00, -18.00, 80.00, 95.00, 'Active') RETURNING type_id"
            );
            typeId = insertType.rows[0].type_id;
            console.log(`   [CSDL] Đã tạo mới loại hàng 'Thịt bò' (ID: ${typeId}, Nhiệt độ bảo quản: -25°C đến -18°C)`);
        }

        // 3. Truy vấn dữ liệu thực tế làm tham chiếu
        console.log('\n[DEBUG] Bước 3: Truy vấn dữ liệu thực tế (Hợp đồng, Bãi)...');
        const contractRes = await dbClient.query("SELECT contract_id, contract_number FROM contracts WHERE status = 'Active' LIMIT 1");
        const contract = contractRes.rows[0];
        if (!contract) throw new Error('Không tìm thấy hợp đồng Active nào!');
        console.log(`   [CSDL] Hợp đồng mẫu: ${contract.contract_number}`);

        const yardRes = await dbClient.query("SELECT yard_id, yard_name FROM yards WHERE status = 'Active' LIMIT 1");
        const yard = yardRes.rows[0];
        if (!yard) throw new Error('Không tìm thấy bãi (Yard) Active nào!');
        console.log(`   [CSDL] Bãi mẫu: ${yard.yard_name}`);

        // Tìm block có ưu tiên hoặc có hỗ trợ Reefer
        const blockRes = await dbClient.query("SELECT block_id, block_name FROM blocks WHERE yard_id = $1 AND status = 'Active' LIMIT 1", [yard.yard_id]);
        const block = blockRes.rows[0];
        if (!block) throw new Error('Không tìm thấy Block Active nào!');
        console.log(`   [CSDL] Block đích: ${block.block_name}`);

        // Lấy danh sách tài xế nội bộ đang rảnh
        const busyDriversRes = await dbClient.query(`
            SELECT DISTINCT jo.driver_id 
            FROM job_orders jo
            JOIN (
                SELECT DISTINCT ON (job_id) job_id, status 
                FROM job_progress 
                ORDER BY job_id, completed_at DESC
            ) jp ON jo.job_id = jp.job_id
            WHERE jp.status IN ('PENDING', 'IN_PROGRESS', 'PICKED_UP', 'GATE_CHECKED') 
              AND jo.driver_id IS NOT NULL
        `);
        const busyDriverIds = new Set(busyDriversRes.rows.map(r => r.driver_id));
        const allInternalDriversRes = await dbClient.query(`
            SELECT d.driver_id, d.full_name FROM drivers d JOIN users u ON d.user_id = u.user_id WHERE d.is_internal = true AND u.status = 'Active'
        `);
        const freeInternalDrivers = allInternalDriversRes.rows.filter(d => !busyDriverIds.has(d.driver_id));
        console.log(`   [CSDL] Số tài xế nội bộ đang rảnh: ${freeInternalDrivers.length}`);

        // 4. Tạo và chạy flow cho 2 Container lạnh
        console.log('\n[DEBUG] Bước 4: Khởi chạy flow nhập 2 container lạnh...');

        for (let i = 1; i <= 2; i++) {
            const randomSuffix = Math.floor(1000 + Math.random() * 9000);
            const containerNo = getISO6346Container(randomSuffix);
            
            console.log(`\n------------------------------------------------------`);
            console.log(`[CONTAINER LẠNH ${i}/2] Container: ${containerNo}`);
            console.log(`------------------------------------------------------`);

            // Quyết định phân bổ tài xế: Container 1 dùng tài xế nội bộ, Container 2 mô phỏng tài xế ngoài T3
            let driverId = null;
            let isT3 = false;
            
            if (i === 1 && freeInternalDrivers.length > 0) {
                const selectedDriver = freeInternalDrivers.shift();
                driverId = selectedDriver.driver_id;
                console.log(`[DEBUG] Phân bổ tài xế nội bộ: ${selectedDriver.full_name}`);
            } else {
                isT3 = true;
                console.log(`[DEBUG] Phân bổ tài xế bên thứ 3 (T3) - Sẽ thực hiện tự động khai báo`);
            }

            // A. Khởi tạo lệnh GATEIN (Lưu ý: isReefer: true, typeId: Thịt bò)
            const jobPayload = {
                isoCode: containerNo,
                driverId: driverId || undefined,
                jobType: 'GATEIN',
                sizeType: '40RE', // Reefer Container
                maxPayload: 32500,
                tareWeight: 4200,
                yardId: yard.yard_id,
                blockId: block.block_id,
                contractId: contract.contract_id,
                cargoWeight: 24.5, // 24.5 tấn thịt bò
                isReefer: true,    // CONTAINER LẠNH
                typeId: typeId,    // THỊT BÒ
                startLat: 20.864,
                startLng: 106.682,
                startName: 'Cảng nước sâu Hải Phòng',
                endLat: 20.868,
                endLng: 106.685,
                endName: `${yard.yard_name} - Block ${block.block_name}`,
                routeDistanceM: 800
            };

            console.log(`[DEBUG] Tạo lệnh GATEIN trên hệ thống...`);
            const createRes = await makeApiRequest({
                method: 'POST',
                path: '/job-order',
                headers: dispatcherHeaders
            }, jobPayload);

            if (createRes.statusCode !== 200) {
                console.error(`   [THẤT BẠI] Tạo lệnh lỗi:`, createRes.data);
                continue;
            }

            const jobId = createRes.data.jobId;
            console.log(`   [OK] Đã tạo lệnh. Job ID: ${jobId}`);

            // B. Thực hiện khai báo đối với tài xế T3
            if (isT3) {
                console.log(`[DEBUG] Bắt đầu quy trình tự khai báo tài xế ngoài (T3)...`);
                const codeQuery = await dbClient.query("SELECT verification_code FROM job_orders WHERE job_id = $1", [jobId]);
                const verificationCode = codeQuery.rows[0]?.verification_code;
                
                if (!verificationCode) {
                    console.error(`   [LỖI] Không tìm thấy mã xác nhận trong CSDL.`);
                    continue;
                }

                const jwtToken = generateJobOrderJwt(verificationCode);
                const licensePlate = generateRandomLicensePlate();
                
                const authorizePayload = {
                    code: jwtToken,
                    fullName: `Tài xế Ngoài ${randomSuffix}`,
                    phone: `0904${randomSuffix}`,
                    idNumber: `CCCD-${randomSuffix}`,
                    licensePlate: licensePlate,
                    vehicleType: 'Xe Đầu Kéo Lạnh'
                };

                const authRes = await makeApiRequest({
                    method: 'POST',
                    path: '/job-order/authorize'
                }, authorizePayload);

                if (authRes.statusCode !== 200) {
                    console.error(`   [THẤT BẠI] Khai báo thông tin T3 lỗi:`, authRes.data);
                    continue;
                }
                console.log(`   [OK] Đăng ký tài xế ngoài thành công. Xe: ${licensePlate}`);
            }

            // Chạy tuần tự các bước trạng thái
            const transition = async (step, label, headers) => {
                console.log(`[DEBUG] Thay đổi trạng thái -> [${label}]...`);
                const res = await makeApiRequest({
                    method: 'PATCH',
                    path: `/job-order/${jobId}/${step}`,
                    headers: headers
                });
                if (res.statusCode === 200) {
                    console.log(`   -> Bước [${label}]: THÀNH CÔNG`);
                    return true;
                } else {
                    console.error(`   -> Bước [${label}]: THẤT BẠI (${res.statusCode})`, res.data);
                    return false;
                }
            };

            // 1. Nhận lệnh (IN_PROGRESS)
            if (!(await transition('accept', 'IN_PROGRESS', dispatcherHeaders))) continue;

            // 2. Đã lấy container lạnh (PICKED_UP)
            if (!(await transition('pickup', 'PICKED_UP', dispatcherHeaders))) continue;

            // 3. Qua cổng (GATE_CHECKED) - Hệ thống sẽ tự động chạy thuật toán tìm slot Reefer tối ưu
            if (!(await transition('gate-check', 'GATE_CHECKED', gatekeeperHeaders))) continue;

            // Truy vấn vị trí bãi được cấp
            const jobCheck = await dbClient.query("SELECT occupied_pos, block_id FROM job_orders WHERE job_id = $1", [jobId]);
            const occupiedPosStr = jobCheck.rows[0]?.occupied_pos;
            console.log(`   [CSDL - THUẬT TOÁN] Vị trí bãi tự động tìm được cho container lạnh: ${JSON.stringify(occupiedPosStr)}`);

            // 4. Hoàn thành (COMPLETED) - Container chính thức vào bãi và cắm điện reefer
            if (!(await transition('complete', 'COMPLETED', adminHeaders))) continue;

            // Xác minh lại sổ kho
            const ledgerCheck = await dbClient.query(`
                SELECT il.ledger_id, ild.occupied_pos, il.is_reefer, il.type_id
                FROM inventory_ledger il
                JOIN inventory_ledger_details ild ON il.ledger_id = ild.ledger_id
                WHERE ild.job_id = $1
            `, [jobId]);
            
            if (ledgerCheck.rows.length > 0) {
                const ledger = ledgerCheck.rows[0];
                console.log(`   [XÁC MINH THÀNH CÔNG] Sổ kho ID: ${ledger.ledger_id}`);
                console.log(`     - Trạng thái: Đã xếp vào ô lạnh có cắm điện tại vị trí: ${JSON.stringify(ledger.occupied_pos)}`);
                console.log(`     - Loại hàng: ID ${ledger.type_id} (Thịt bò), Container Reefer: ${ledger.is_reefer}`);
            } else {
                console.error(`   [CẢNH BÁO] Không tìm thấy thông tin sổ kho sau khi hoàn thành!`);
            }
        }

        console.log('\n================================================================');
        console.log('             ĐÃ HOÀN THÀNH LUỒNG MÔ PHỎNG NHẬP BÃI');
        console.log('================================================================');
        
    } catch (error) {
        console.error('Lỗi khi thực hiện mô phỏng:', error);
    } finally {
        await dbClient.end();
        console.log('[DEBUG] Đã đóng kết nối cơ sở dữ liệu.');
    }
}

run();
