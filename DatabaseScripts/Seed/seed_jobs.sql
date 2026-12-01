-- 1. Insert 10 dummy containers
INSERT INTO containers (iso_code, size_type, tare_weight, max_payload, status) VALUES
('MSKU8240562', '40HC', 3800, 28000, 'Active'),
('APZU4810293', '40HC', 3800, 28000, 'Active'),
('OOLU9284019', '40HC', 3800, 28000, 'Active'),
('CMAU3948102', '40HC', 3800, 28000, 'Active'),
('MEDU1029384', '40HC', 3800, 28000, 'Active'),
('HPLU5829104', '40HC', 3800, 28000, 'Active'),
('ONEU8392019', '40HC', 3800, 28000, 'Active'),
('COSU4019284', '40HC', 3800, 28000, 'Active'),
('EMCU2039481', '40HC', 3800, 28000, 'Active'),
('YMLU3049102', '40HC', 3800, 28000, 'Active')
ON CONFLICT (iso_code) DO NOTHING;

-- 2. Clean old test drivers and vehicles to ensure script is idempotent
DELETE FROM job_progress WHERE job_id IN (
    SELECT job_id FROM job_orders WHERE driver_id IN (
        'd1111111-1111-1111-1111-111111111111', 'd2222222-2222-2222-2222-222222222222',
        'd3333333-3333-3333-3333-333333333333', 'd4444444-4444-4444-4444-444444444444',
        'd5555555-5555-5555-5555-555555555555', 'd6666666-6666-6666-6666-666666666666',
        'd7777777-7777-7777-7777-777777777777', 'd8888888-8888-8888-8888-888888888888',
        'd9999999-9999-9999-9999-999999999999', 'daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
    )
);

DELETE FROM job_orders WHERE driver_id IN (
    'd1111111-1111-1111-1111-111111111111', 'd2222222-2222-2222-2222-222222222222',
    'd3333333-3333-3333-3333-333333333333', 'd4444444-4444-4444-4444-444444444444',
    'd5555555-5555-5555-5555-555555555555', 'd6666666-6666-6666-6666-666666666666',
    'd7777777-7777-7777-7777-777777777777', 'd8888888-8888-8888-8888-888888888888',
    'd9999999-9999-9999-9999-999999999999', 'daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
);

DELETE FROM containers WHERE iso_code LIKE 'TX000000%';

DELETE FROM users WHERE username IN ('tx1', 'tx2', 'tx3', 'tx4', 'tx5', 'tx6', 'tx7', 'tx8', 'tx9', 'tx10');

INSERT INTO users (user_id, username, password_hash, role_id, full_name, phone, email, create_at, status) VALUES
('d1111111-1111-1111-1111-111111111111', 'tx1', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Nguyễn Văn Hùng', '0912384910', 'tx1@gmail.com', CURRENT_TIMESTAMP, 'Active'),
('d2222222-2222-2222-2222-222222222222', 'tx2', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Trần Minh Đức', '0984920194', 'tx2@gmail.com', CURRENT_TIMESTAMP, 'Active'),
('d3333333-3333-3333-3333-333333333333', 'tx3', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Lê Hoàng Nam', '0904819284', 'tx3@gmail.com', CURRENT_TIMESTAMP, 'Active'),
('d4444444-4444-4444-4444-444444444444', 'tx4', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Phạm Văn Long', '0938491029', 'tx4@gmail.com', CURRENT_TIMESTAMP, 'Active'),
('d5555555-5555-5555-5555-555555555555', 'tx5', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Hoàng Văn An', '0977284910', 'tx5@gmail.com', CURRENT_TIMESTAMP, 'Active'),
('d6666666-6666-6666-6666-666666666666', 'tx6', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Vũ Tiến Thành', '0901234567', 'tx6@gmail.com', CURRENT_TIMESTAMP, 'Active'),
('d7777777-7777-7777-7777-777777777777', 'tx7', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Đỗ Mạnh Quỳnh', '0987654321', 'tx7@gmail.com', CURRENT_TIMESTAMP, 'Active'),
('d8888888-8888-8888-8888-888888888888', 'tx8', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Bùi Văn Sang', '0911223344', 'tx8@gmail.com', CURRENT_TIMESTAMP, 'Active'),
('d9999999-9999-9999-9999-999999999999', 'tx9', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Trương Hoàng Hải', '0922334455', 'tx9@gmail.com', CURRENT_TIMESTAMP, 'Active'),
('daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'tx10', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Ngô Quốc Trung', '0933445566', 'tx10@gmail.com', CURRENT_TIMESTAMP, 'Active');

-- 3. Insert 10 vehicles
DELETE FROM vehicles WHERE license_plate IN (
    '15C-284.01', '15C-284.02', '15C-284.03', '15C-284.04', '15C-284.05',
    '15C-284.06', '15C-284.07', '15C-284.08', '15C-284.09', '15C-284.10'
);

INSERT INTO vehicles (license_plate, vehicle_type, status, create_at) VALUES
('15C-284.01', 'Xe đầu kéo', 'Active', CURRENT_TIMESTAMP),
('15C-284.02', 'Xe đầu kéo', 'Active', CURRENT_TIMESTAMP),
('15C-284.03', 'Xe đầu kéo', 'Active', CURRENT_TIMESTAMP),
('15C-284.04', 'Xe đầu kéo', 'Active', CURRENT_TIMESTAMP),
('15C-284.05', 'Xe đầu kéo', 'Active', CURRENT_TIMESTAMP),
('15C-284.06', 'Xe đầu kéo', 'Active', CURRENT_TIMESTAMP),
('15C-284.07', 'Xe đầu kéo', 'Active', CURRENT_TIMESTAMP),
('15C-284.08', 'Xe đầu kéo', 'Active', CURRENT_TIMESTAMP),
('15C-284.09', 'Xe đầu kéo', 'Active', CURRENT_TIMESTAMP),
('15C-284.10', 'Xe đầu kéo', 'Active', CURRENT_TIMESTAMP);

-- 4. Create association mapping in a temp table
CREATE TEMP TABLE temp_seeding (
    idx SERIAL,
    driver_id UUID,
    vehicle_id INT,
    status VARCHAR(50),
    iso_code VARCHAR(50)
);

INSERT INTO temp_seeding (driver_id, vehicle_id, status, iso_code) VALUES
('d1111111-1111-1111-1111-111111111111', (SELECT vehicle_id FROM vehicles WHERE license_plate = '15C-284.01'), 'CANCELLED', 'MSKU8240562'),
('d2222222-2222-2222-2222-222222222222', (SELECT vehicle_id FROM vehicles WHERE license_plate = '15C-284.02'), 'PENDING', 'APZU4810293'),
('d3333333-3333-3333-3333-333333333333', (SELECT vehicle_id FROM vehicles WHERE license_plate = '15C-284.03'), 'PENDING', 'OOLU9284019'),
('d4444444-4444-4444-4444-444444444444', (SELECT vehicle_id FROM vehicles WHERE license_plate = '15C-284.04'), 'PENDING', 'CMAU3948102'),
('d5555555-5555-5555-5555-555555555555', (SELECT vehicle_id FROM vehicles WHERE license_plate = '15C-284.05'), 'PENDING', 'MEDU1029384'),
('d6666666-6666-6666-6666-666666666666', (SELECT vehicle_id FROM vehicles WHERE license_plate = '15C-284.06'), 'IN_PROGRESS', 'HPLU5829104'),
('d7777777-7777-7777-7777-777777777777', (SELECT vehicle_id FROM vehicles WHERE license_plate = '15C-284.07'), 'IN_PROGRESS', 'ONEU8392019'),
('d8888888-8888-8888-8888-888888888888', (SELECT vehicle_id FROM vehicles WHERE license_plate = '15C-284.08'), 'IN_PROGRESS', 'COSU4019284'),
('d9999999-9999-9999-9999-999999999999', (SELECT vehicle_id FROM vehicles WHERE license_plate = '15C-284.09'), 'IN_PROGRESS', 'EMCU2039481'),
('daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (SELECT vehicle_id FROM vehicles WHERE license_plate = '15C-284.10'), 'IN_PROGRESS', 'YMLU3049102');

-- 5. Insert Job Orders
DO $$
DECLARE
    r RECORD;
    new_job_id UUID;
BEGIN
    FOR r IN SELECT * FROM temp_seeding LOOP
        new_job_id := gen_random_uuid();
        
        -- Insert Job Order
        INSERT INTO job_orders (
            job_id, driver_id, vehicle_id, yard_id, block_id, job_type, iso_code, 
            contract_id, create_at, is_reefer
        ) VALUES (
            new_job_id, r.driver_id, r.vehicle_id, 1, 1, 'GATEIN', r.iso_code, 
            '11111111-1111-1111-1111-111111111111', CURRENT_TIMESTAMP, FALSE
        );

        -- Insert initial progress status
        INSERT INTO job_progress (progress_id, job_id, status, completed_at)
        VALUES (gen_random_uuid(), new_job_id, r.status, CURRENT_TIMESTAMP);
    END LOOP;
END $$;

DROP TABLE temp_seeding;
