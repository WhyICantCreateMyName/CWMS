const https = require('https');

const API_BASE = 'https://api.thanhcanghaiphong.online';

function request(options, postData) {
    return new Promise((resolve, reject) => {
        const urlObj = new URL(options.url || API_BASE + options.path);
        const reqOptions = {
            method: options.method || 'GET',
            hostname: urlObj.hostname,
            path: urlObj.pathname + urlObj.search,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        };

        const req = https.request(reqOptions, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                let parsed = data;
                try {
                    parsed = JSON.parse(data);
                } catch (e) {}
                resolve({ statusCode: res.statusCode, headers: res.headers, data: parsed });
            });
        });

        req.on('error', (err) => {
            reject(err);
        });

        if (postData) {
            req.write(JSON.stringify(postData));
        }
        req.end();
    });
}

async function login(username, password) {
    const res = await request({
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

// ISO 6346 Check Digit calculator helper
function getISO6346Container(serialSuffix) {
    const prefix = 'TCHP'; // 4 characters
    // Serial number is exactly 6 digits. Let's make it '99' + 4-digit suffix
    const serial = `99${serialSuffix.toString().padStart(4, '0')}`;
    const baseContainer = prefix + serial; // 10 characters
    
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
    try {
        console.log('======================================================');
        console.log('STARTING BATCH 50 GATEIN LIFE-CYCLE TEST SIMULATION');
        console.log('======================================================\n');

        // 1. Authenticate all required roles
        console.log('Step 1: Authenticating all required roles...');
        const dispatcher = await login('pp1@123', '123456');
        const driver = await login('tx123@gmail.com', '123456');
        const gatekeeper = await login('bv1@gmail.com', '123456');
        const admin = await login('khanh8a1vts', '123456');
        console.log('   All roles authenticated successfully!');

        const dispatcherHeaders = { 'Authorization': `Bearer ${dispatcher.token}` };
        const driverHeaders = { 'Authorization': `Bearer ${driver.token}` };
        const gatekeeperHeaders = { 'Authorization': `Bearer ${gatekeeper.token}` };
        const adminHeaders = { 'Authorization': `Bearer ${admin.token}` };

        // 2. Fetch driver list for fallback driver allocation if needed
        let finalDriverId = driver.driverId;
        if (!finalDriverId) {
            console.log('-> Fetching a driver with driverId from the list...');
            const listRes = await request({
                method: 'GET',
                path: '/user?roleId=3&limit=10',
                headers: dispatcherHeaders
            });
            if (listRes.statusCode === 200) {
                const drivers = listRes.data.data || [];
                for (const d of drivers) {
                    if (d.driverInfo && d.driverInfo.driverId) {
                        finalDriverId = d.driverInfo.driverId;
                        break;
                    }
                }
            }
        }
        console.log(`Using Driver ID: ${finalDriverId}`);

        // Fetch active Contract ID
        let contractId = null;
        const contractRes = await request({
            method: 'GET',
            path: '/contract?limit=1',
            headers: dispatcherHeaders
        });
        if (contractRes.statusCode === 200 && contractRes.data?.data?.length > 0) {
            contractId = contractRes.data.data[0].contractId;
        }
        console.log(`Using Contract ID: ${contractId}\n`);

        console.log('Step 2: Processing 50 GATEIN job orders sequentially...');
        let successCount = 0;

        for (let idx = 1; idx <= 50; idx++) {
            // Generate unique serial suffix (between 1000 and 9999)
            const randomSuffix = Math.floor(1000 + Math.random() * 9000);
            const containerNo = getISO6346Container(randomSuffix);

            console.log(`\n--------------------------------------------`);
            console.log(`[Job ${idx}/50] Container: ${containerNo}`);
            console.log(`--------------------------------------------`);

            // A. Create Job Order
            const jobPayload = {
                isoCode: containerNo,
                driverId: finalDriverId,
                jobType: 'GATEIN',
                sizeType: '40HC',
                maxPayload: 30480,
                tareWeight: 3800,
                yardId: 1,
                blockId: 1,
                contractId: contractId || undefined,
                cargoWeight: 20000,
                isReefer: false,
                startLat: 20.865,
                startLng: 106.683,
                startName: 'Cảng Hải Phòng',
                endLat: 20.868,
                endLng: 106.685,
                endName: 'Khu bãi A - Block 1',
                routeDistanceM: 500
            };

            const createRes = await request({
                method: 'POST',
                path: '/job-order',
                headers: dispatcherHeaders
            }, jobPayload);

            if (createRes.statusCode !== 200) {
                console.error(`   [FAILED] Create Job Order failed: ${createRes.statusCode}`, createRes.data);
                continue;
            }

            const jobId = createRes.data.jobId;
            console.log(`   [SUCCESS] Created Job Order. ID: ${jobId}`);

            // Function to perform status transitions
            const patchTransition = async (endpoint, stepLabel, headers) => {
                const res = await request({
                    method: 'PATCH',
                    path: `/job-order/${jobId}/${endpoint}`,
                    headers: headers
                });
                if (res.statusCode === 200) {
                    console.log(`   -> ${stepLabel}: SUCCESS (200)`);
                    return true;
                } else {
                    console.error(`   -> ${stepLabel}: FAILED (${res.statusCode})`, res.data);
                    return false;
                }
            };

            // B. Transition: Accept (Driver)
            const acceptOk = await patchTransition('accept', 'Accept Job (PENDING -> IN_PROGRESS)', driverHeaders);
            if (!acceptOk) continue;

            // C. Transition: Pickup (Driver)
            const pickupOk = await patchTransition('pickup', 'Pick Up (IN_PROGRESS -> PICKED_UP)', driverHeaders);
            if (!pickupOk) continue;

            // D. Transition: Gate Check (Gatekeeper)
            const gateCheckOk = await patchTransition('gate-check', 'Gate Check (PICKED_UP -> GATE_CHECKED)', gatekeeperHeaders);
            if (!gateCheckOk) continue;

            // E. Transition: Complete (Admin)
            const completeOk = await patchTransition('complete', 'Complete (GATE_CHECKED -> COMPLETED)', adminHeaders);
            if (completeOk) {
                successCount++;
                console.log(`   [COMPLETE] Job ${idx} finished successfully!`);
            }

            // Quick delay to avoid overloading
            await new Promise(r => setTimeout(r, 100));
        }

        console.log('\n======================================================');
        console.log(`COMPLETED BATCH OPERATION SUMMARY`);
        console.log(`Successful workflows: ${successCount} / 50`);
        console.log('======================================================');

    } catch (error) {
        console.error('An error occurred during batch simulation:', error);
    }
}

run();
