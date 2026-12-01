-- 1. Seed default Yard
INSERT INTO yards (yard_id, yard_name, address, status) VALUES
(1, 'Cảng Hải Phòng - Yard A', '123 Ngô Quyền, Hải Phòng', 'Active')
ON CONFLICT (yard_id) DO NOTHING;

-- 2. Seed default Blocks 1 to 7 (required for FK constraints in job_orders and ledgers)
INSERT INTO blocks (block_id, block_name, default_stack_weight_limit, yard_id, status, max_rows, max_bays, max_tiers, preferred_size_teu) VALUES
(1, 'Block 1', 150.00, 1, 'Active', 6, 39, 5, 1.00),
(2, 'Block 2', 150.00, 1, 'Active', 6, 39, 5, 1.00),
(3, 'Block 3', 150.00, 1, 'Active', 6, 39, 5, 1.00),
(4, 'Block 4', 150.00, 1, 'Active', 6, 39, 5, 1.00),
(5, 'Block 5', 150.00, 1, 'Active', 6, 39, 5, 1.00),
(6, 'Block 6', 150.00, 1, 'Active', 6, 39, 5, 1.00),
(7, 'Block 7', 150.00, 1, 'Active', 6, 39, 5, 1.00)
ON CONFLICT (block_id) DO NOTHING;

-- 3. Seed Roles
INSERT INTO roles (role_id, role_name) VALUES
(1, 'Admin'),
(2, 'Dispatcher'),
(3, 'Driver'),
(4, 'Gatekeeper')
ON CONFLICT (role_id) DO UPDATE SET role_name = EXCLUDED.role_name;

-- 2. Seed 4 system users (Password for all: 123456)
INSERT INTO users (user_id, username, password_hash, role_id, full_name, phone, email, status) VALUES
('11111111-1111-1111-1111-111111111111', 'admin', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 1, 'System Administrator', '0912345678', 'admin@cwms.com', 'Active'),
('22222222-2222-2222-2222-222222222222', 'dispatcher', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 2, 'Main Dispatcher', '0987654321', 'dispatcher@cwms.com', 'Active'),
('33333333-3333-3333-3333-333333333333', 'driver', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 3, 'Internal Driver', '0901234567', 'driver@cwms.com', 'Active'),
('44444444-4444-4444-4444-444444444444', 'gatekeeper', '$2a$11$eEekim2jPk77LFGCSn9gX.NfZMAi5uqd2v6rSZDVa/mHW/DKQ.paa', 4, 'Gate Guard', '0977777777', 'gatekeeper@cwms.com', 'Active')
ON CONFLICT (username) DO UPDATE SET 
    password_hash = EXCLUDED.password_hash,
    role_id = EXCLUDED.role_id,
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    status = EXCLUDED.status;
