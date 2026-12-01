-- Clean and Recreate 7 pristine blocks, 3 Drivers, 3 Vehicles, 2000 Containers and 2000 completed GATEIN Job Orders
BEGIN;

-- 1. Deep clean all test data created after May 1st to restore pristine database state
DELETE FROM job_progress WHERE job_id IN (SELECT job_id FROM job_orders WHERE create_at >= '2026-05-01'::timestamptz);
DELETE FROM inventory_ledger WHERE gate_in_time >= '2026-05-01'::timestamptz OR gate_in_time IS NULL;
DELETE FROM job_orders WHERE create_at >= '2026-05-01'::timestamptz;
DELETE FROM containers WHERE create_at >= '2026-05-01'::timestamptz;

-- Delete any test blocks created from previous attempts to prevent duplicates
DELETE FROM blocks WHERE block_name IN ('Block 2', 'Block 6', 'Block 7');

-- 2. Restore/Update the original 4 blocks to standard 20 physical bays (39 system bays)
UPDATE blocks SET max_bays = 39, max_rows = 6, max_tiers = 5 WHERE block_id IN (1, 2, 3, 4);

-- 3. Create 3 new blocks to complete the 7-block standard yard layout
INSERT INTO blocks (block_name, default_stack_weight_limit, yard_id, status, max_rows, max_bays, max_tiers, position, preferred_size_teu) VALUES 
('Block 2', 150.00, 1, 'Active', 6, 39, 5, '{34,165,65,23}', 1.00),
('Block 6', 150.00, 1, 'Active', 6, 39, 5, '{34,209,58,43}', 1.00),
('Block 7', 150.00, 1, 'Active', 6, 39, 5, '{32,266,65,37}', 1.00);

-- 4. Insert 3 new Drivers with real Vietnamese names (role_id = 3)
INSERT INTO users (user_id, username, password_hash, role_id, full_name, phone, email, create_at, status) VALUES
('d1111111-1111-1111-1111-111111111111', 'tx1', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Nguyễn Văn Hùng', '0912384910', 'tx1@gmail.com', CURRENT_TIMESTAMP, 'Active'),
('d2222222-2222-2222-2222-222222222222', 'tx2', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Trần Minh Đức', '0984920194', 'tx2@gmail.com', CURRENT_TIMESTAMP, 'Active'),
('d3333333-3333-3333-3333-333333333333', 'tx3', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Lê Hoàng Nam', '0904819284', 'tx3@gmail.com', CURRENT_TIMESTAMP, 'Active')
ON CONFLICT (user_id) DO NOTHING;

-- 5. Insert 3 new Vehicles with realistic Vietnamese plates
INSERT INTO vehicles (license_plate, vehicle_type, status, create_at) VALUES
('15C-284.91', 'Xe đầu kéo', 'Active', CURRENT_TIMESTAMP),
('15C-305.82', 'Xe đầu kéo', 'Active', CURRENT_TIMESTAMP),
('15C-194.73', 'Xe đầu kéo', 'Active', CURRENT_TIMESTAMP)
ON CONFLICT (license_plate) DO NOTHING;

-- Create temporary storage for driver and vehicle IDs for dynamic assignment
CREATE TEMP TABLE temp_drivers (
    idx SERIAL,
    driver_id UUID,
    vehicle_id INT
);

INSERT INTO temp_drivers (driver_id, vehicle_id)
SELECT d.user_id, v.vehicle_id
FROM users d
JOIN vehicles v ON v.license_plate = CASE 
    WHEN d.username = 'tx1' THEN '15C-284.91'
    WHEN d.username = 'tx2' THEN '15C-305.82'
    WHEN d.username = 'tx3' THEN '15C-194.73'
END
WHERE d.username IN ('tx1', 'tx2', 'tx3');

-- 6. Create a PL/pgSQL block to generate 2000 containers and their corresponding Job Orders / Ledgers
DO $$
DECLARE
    v_iso_code VARCHAR;
    v_size_type VARCHAR;
    v_max_payload NUMERIC := 30480.00;
    v_tare_weight NUMERIC := 4000.00;
    v_contract_id UUID;
    v_driver_id UUID;
    v_vehicle_id INT;
    v_job_id UUID;
    v_ledger_id UUID;
    
    -- Dynamic Block IDs
    v_b1_id INT; -- Block 1
    v_b2_id INT; -- Block 2
    v_b3_id INT; -- Block 3
    v_b4_id INT; -- Block 4
    v_b5_id INT; -- Block 5
    v_b6_id INT; -- Block 6
    v_b7_id INT; -- Block 7
    
    -- Position allocation variables
    v_block_id INT;
    v_bay INT;
    v_row INT;
    v_tier INT;
    
    -- Loop variables
    i INT;
    v_rand NUMERIC;
    v_create_at TIMESTAMPTZ;
    v_completed_at TIMESTAMPTZ;
    v_is_reefer BOOLEAN;
    v_type_id INT;
    v_pos_json JSONB;
    
    -- Stacking indices
    stack_45_count INT := 0;
    stack_20_count INT := 0;
    stack_40_count INT := 0;
    
    -- Prefix pool for realistic ISO codes
    v_prefixes VARCHAR[] := ARRAY['MSKU', 'OOLU', 'APLU', 'CMAU', 'COSU', 'MAEU', 'HLXU', 'TRLU'];
    v_prefix VARCHAR;
    
    -- Contract lists
    c_rich UUID[] := ARRAY[
        '11111111-1111-1111-1111-111111111111'::UUID, -- Gemadept
        '22222222-2222-2222-2222-222222222222'::UUID, -- SNP
        '44444444-4444-4444-4444-444444444444'::UUID  -- Maersk
    ];
    c_others UUID[] := ARRAY[
        '33333333-3333-3333-3333-333333333333'::UUID,
        '55555555-5555-5555-5555-555555555555'::UUID,
        '66666666-6666-6666-6666-666666666666'::UUID,
        '77777777-7777-7777-7777-777777777777'::UUID,
        '88888888-8888-8888-8888-888888888888'::UUID,
        '99999999-9999-9999-9999-999999999999'::UUID,
        '00000000-0000-0000-0000-000000000000'::UUID
    ];
BEGIN
    -- Query the dynamically assigned block IDs
    SELECT block_id INTO v_b1_id FROM blocks WHERE block_name = 'Block 1';
    SELECT block_id INTO v_b2_id FROM blocks WHERE block_name = 'Block 2';
    SELECT block_id INTO v_b3_id FROM blocks WHERE block_name = 'Block 3';
    SELECT block_id INTO v_b4_id FROM blocks WHERE block_name = 'Block 4';
    SELECT block_id INTO v_b5_id FROM blocks WHERE block_name = 'Block 5';
    SELECT block_id INTO v_b6_id FROM blocks WHERE block_name = 'Block 6';
    SELECT block_id INTO v_b7_id FROM blocks WHERE block_name = 'Block 7';

    FOR i IN 1..2000 LOOP
        -- Define Container size categories (200 x 45ft, 800 x 20ft, 1000 x 40ft)
        IF i <= 200 THEN
            v_size_type := 'L5G1'; -- 45ft Dry
            v_is_reefer := false;
            v_type_id := 1;
            
            -- Assign position in Block 4 (dedicated for 45ft) - Even bays of format 4k + 2 (2, 6, 10... 38)
            v_block_id := v_b4_id;
            v_tier := (stack_45_count % 5) + 1; -- 5 tiers
            v_row := ((stack_45_count / 5) % 6) + 1; -- 6 rows
            v_bay := (((stack_45_count / 30) * 4) + 2); -- 2, 6, 10... 38 (max 300 capacity)
            stack_45_count := stack_45_count + 1;
        ELSIF i <= 1000 THEN
            v_size_type := '22G1'; -- 20ft Dry
            v_is_reefer := false;
            v_type_id := 1;
            
            -- Assign position in Block 1 and Block 2 - Only ODD bays (1, 3, 5... 39)
            -- Each block holds 400 of the 800 20ft conts
            v_tier := (stack_20_count % 5) + 1; -- 5 tiers
            v_row := ((stack_20_count / 5) % 6) + 1; -- 6 rows
            v_bay := ((((stack_20_count % 400) / 30) * 2) + 1); -- 1, 3, 5, 7... 39
            
            IF stack_20_count < 400 THEN
                v_block_id := v_b1_id; -- Block 1
            ELSE
                v_block_id := v_b2_id; -- Block 2
            END IF;
            stack_20_count := stack_20_count + 1;
        ELSE
            v_size_type := '42G1'; -- 40ft Dry
            v_is_reefer := false;
            v_type_id := 1;
            
            -- Assign position in Block 3, 5, 6, 7 - Only EVEN bays of format 4k + 2 (2, 6... 38)
            -- Each block holds 250 of the 1000 40ft conts (max 300 capacity per block)
            v_tier := (stack_40_count % 5) + 1; -- 5 tiers
            v_row := ((stack_40_count / 5) % 6) + 1; -- 6 rows
            v_bay := ((((stack_40_count % 250) / 30) * 4) + 2); -- 2, 6, 10, 14... 38
            
            IF stack_40_count < 250 THEN
                v_block_id := v_b3_id; -- Block 3
            ELSIF stack_40_count < 500 THEN
                v_block_id := v_b5_id; -- Block 5
            ELSIF stack_40_count < 750 THEN
                v_block_id := v_b6_id; -- Block 6
            ELSE
                v_block_id := v_b7_id; -- Block 7
            END IF;
            stack_40_count := stack_40_count + 1;
        END IF;

        -- Generate extremely realistic ISO container codes (e.g. MSKU + 7 random digits)
        v_prefix := v_prefixes[floor(random() * 8) + 1];
        LOOP
            v_iso_code := v_prefix || (floor(random() * 9000000) + 1000000)::text;
            IF NOT EXISTS (SELECT 1 FROM containers WHERE iso_code = v_iso_code) THEN
                EXIT;
            END IF;
        END LOOP;

        -- Create Container record - status is 'Active'
        INSERT INTO containers (iso_code, size_type, max_payload, status, create_at, tare_weight)
        VALUES (v_iso_code, v_size_type, v_max_payload, 'Active', CURRENT_TIMESTAMP - INTERVAL '8 days', v_tare_weight);

        -- Contract selection: 90% goes to rich contracts (top 3), 10% to others (7 contracts)
        v_rand := random();
        IF v_rand < 0.90 THEN
            v_contract_id := c_rich[floor(random() * 3) + 1];
        ELSE
            v_contract_id := c_others[floor(random() * 7) + 1];
        END IF;

        -- Driver selection: 30% assigned to internal drivers, 70% null (3rd party)
        v_rand := random();
        IF v_rand < 0.30 THEN
            SELECT driver_id, vehicle_id INTO v_driver_id, v_vehicle_id
            FROM temp_drivers
            WHERE idx = floor(random() * 3) + 1;
        ELSE
            v_driver_id := NULL;
            v_vehicle_id := NULL;
        END IF;

        -- Random creation time within last 7 days
        v_create_at := NOW() - (random() * INTERVAL '7 days');
        v_completed_at := v_create_at + (INTERVAL '15 minutes' + random() * INTERVAL '30 minutes');

        v_job_id := gen_random_uuid();
        v_pos_json := json_build_object('bay', v_bay, 'row', v_row, 'tier', v_tier)::jsonb;

        -- Create completed GATEIN Job Order
        INSERT INTO job_orders (
            job_id, driver_id, vehicle_id, job_type, completed_at, iso_code, 
            create_at, yard_id, block_id, occupied_pos, contract_id, 
            cargo_weight, is_reefer, type_id, storage_deadline, route_distance_m
        ) VALUES (
            v_job_id, v_driver_id, v_vehicle_id, 'GATEIN', v_completed_at, v_iso_code,
            v_create_at, 1, v_block_id, v_pos_json, v_contract_id,
            18.50, v_is_reefer, v_type_id, v_completed_at + INTERVAL '30 days', NULL
        );

        -- Create Progress Timeline entries
        INSERT INTO job_progress (progress_id, job_id, status, completed_at) VALUES
        (gen_random_uuid(), v_job_id, 'PENDING', v_create_at),
        (gen_random_uuid(), v_job_id, 'IN_PROGRESS', v_create_at + INTERVAL '5 minutes'),
        (gen_random_uuid(), v_job_id, 'GATE_CHECKED', v_create_at + INTERVAL '10 minutes'),
        (gen_random_uuid(), v_job_id, 'YARD_CHECKED', v_completed_at - INTERVAL '2 minutes'),
        (gen_random_uuid(), v_job_id, 'COMPLETED', v_completed_at);

        -- Create Inventory Ledger entry
        v_ledger_id := gen_random_uuid();
        INSERT INTO inventory_ledger (
            ledger_id, block_id, gate_in_time, gate_out_time, status, 
            blocked_bay, occupied_pos, contract_id, cargo_weight, 
            iso_code, yard_id, job_id, is_reefer, type_id, storage_deadline
        ) VALUES (
            v_ledger_id, v_block_id, v_completed_at, NULL, 'IN_YARD',
            NULL, v_pos_json, v_contract_id, 18.50,
            v_iso_code, 1, v_job_id, v_is_reefer, v_type_id, v_completed_at + INTERVAL '30 days'
        );

    END LOOP;
END $$;

DROP TABLE temp_drivers;

COMMIT;
