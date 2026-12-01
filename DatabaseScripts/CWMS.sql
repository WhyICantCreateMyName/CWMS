-- =========================================================================
-- 1. Nhóm Quản trị Người dùng & Phân quyền (Authentication & RBAC)
-- ===========================

CREATE TABLE roles (
    role_id SMALLSERIAL PRIMARY KEY,
    role_name VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role_id SMALLINT NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    license_class VARCHAR(10),     -- Nullable: Chỉ dùng cho tài xế
	email varchar(255) NOT NULL,
    status varchar(20) DEFAULT TRUE,
	create_at TIMESTAMPTZ DEFAULT NOW(),
    FOREIGN KEY (role_id) REFERENCES roles(role_id)
);

-- =========================================================================
-- 3. Nhóm Nghiệp vụ lõi (Business Logic: Khách hàng & Hợp đồng)
-- =========================================================================

CREATE TABLE customers (
    customer_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	email varchar(255),
	phone varchar(20),
    company_name VARCHAR(255) NOT NULL,
    tax_code VARCHAR(50) UNIQUE,
	status Varchar(20) default 'Active'
);

CREATE TABLE contracts (
    contract_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL,
    contract_number VARCHAR(50) UNIQUE NOT NULL, -- Số hợp đồng (VD: 2026/HĐNT-CWMS)
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,

    -- ==========================================
    -- ĐIỀU 2.1: Phí Nâng/Hạ (LoLo)
    -- ==========================================
    lolo_20ft_fee DECIMAL(15, 2) NOT NULL,       -- Giá cho 20ft (VD: 400,000)
    lolo_40ft_45ft_fee DECIMAL(15, 2) NOT NULL,  -- Giá cho 40/45ft (VD: 650,000)

    -- ==========================================
    -- ĐIỀU 2.2: Cấu hình Lưu bãi Lũy tiến (Tính theo TEU/Ngày)
    -- ==========================================
    free_days INT NOT NULL DEFAULT 7,            -- Số ngày miễn phí đầu tiên
    tier1_max_day INT NOT NULL DEFAULT 14,       -- Mốc bậc 1 (VD: đến ngày 14)
    tier1_fee DECIMAL(15, 2) NOT NULL,           -- Đơn giá bậc 1 (VD: 30,000)
    tier2_max_day INT NOT NULL DEFAULT 30,       -- Mốc bậc 2 (VD: đến ngày 30)
    tier2_fee DECIMAL(15, 2) NOT NULL,           -- Đơn giá bậc 2 (VD: 60,000)
    tier3_fee DECIMAL(15, 2) NOT NULL,           -- Đơn giá bậc 3 (Từ ngày 31 trở đi - VD: 100,000)

    -- ==========================================
    -- ĐIỀU 2.3: Phụ phí dịch vụ
    -- ==========================================
    reefer_power_fee DECIMAL(15, 2) NOT NULL,    -- Phí cắm điện (Tính theo giờ - VD: 25,000)
    
    status VARCHAR(20) DEFAULT 'Active',         -- Trạng thái: Active, Expired, Terminated
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

CREATE TABLE invoices (
    invoice_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number VARCHAR(50) UNIQUE NOT NULL,  -- Số hóa đơn (Tự động sinh: INV-2026-001)
    contract_id UUID NOT NULL,
    customer_id UUID NOT NULL,                   -- Lưu kèm để query nhanh báo cáo công nợ
    
    -- Kỳ thanh toán (VD: Từ 01/05/2026 đến 31/05/2026)
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,                      -- Hạn chót thanh toán (Thường là issue_date + 15 ngày)
    
    -- Dữ liệu tài chính
    subtotal DECIMAL(15, 2) NOT NULL,            -- Tổng tiền trước thuế
    vat_rate DECIMAL(5, 2) DEFAULT 8.00,         -- Thuế suất VAT (%)
    vat_amount DECIMAL(15, 2) NOT NULL,          -- Tiền thuế
    total_amount DECIMAL(15, 2) NOT NULL,        -- Tổng thanh toán cuối cùng
    
    -- Quản lý quy trình gửi file
    status VARCHAR(20) DEFAULT 'Draft',          -- Draft (Bản nháp), Issued (Đã gửi khách), Paid (Đã thu tiền), Overdue (Quá hạn)
    pdf_url VARCHAR(500),                        -- Đường dẫn tải file PDF hóa đơn lưu trên Cloud (S3/MinIO)
    
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (contract_id) REFERENCES contracts(contract_id),
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

CREATE TABLE invoice_lines (
    line_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL,
    
    -- Liên kết vết (Traceability) về sự kiện lưu bãi
    -- Giúp đối soát: "Dòng tính tiền này là của lần Gate-in nào?"
    ledger_id UUID,                              
    iso_code VARCHAR(11) NOT NULL,               -- Mã container bị tính tiền
    
    charge_type VARCHAR(50) NOT NULL,            -- Loại phí: 'LoLo', 'Storage_Tier1', 'Storage_Tier2', 'Reefer_Power'
    description VARCHAR(255),                    -- Diễn giải (VD: "Phí lưu bãi bậc 2 từ ngày 15 đến 20")
    
    quantity DECIMAL(10, 2) NOT NULL,            -- Số lượng (VD: 2 lượt LoLo, hoặc 5 ngày, hoặc 48 giờ cắm điện)
    unit_price DECIMAL(15, 2) NOT NULL,          -- Đơn giá áp dụng lúc đó
    total_price DECIMAL(15, 2) NOT NULL,         -- Thành tiền (quantity * unit_price)
    
    FOREIGN KEY (invoice_id) REFERENCES invoices(invoice_id)
    -- Nếu bảng inventory_ledger của bạn dùng ledger_id kiểu UUID, bạn có thể thêm:
    -- FOREIGN KEY (ledger_id) REFERENCES inventory_ledger(ledger_id)
);

-- =========================================================================
-- 2. Nhóm Danh mục & Không gian bãi (Master Data & Yard Topology)
-- =========================================================================
CREATE TABLE vehicles (
    vehicle_id SERIAL PRIMARY KEY,
    license_plate VARCHAR(20) UNIQUE NOT NULL,
    vehicle_type VARCHAR(50) NOT NULL,
    is_internal BOOLEAN DEFAULT TRUE,
	status VARCHAR(20) DEFAULT 'Active'
);

CREATE TABLE yards (
	yard_id serial primary key,
	yard_name varchar(255) not null,
	address varchar(255) not null,
	status VARCHAR(20) DEFAULT 'Active'
);


create table cargo_types(
	type_id smallserial primary key,
	type varchar(255),
	status VARCHAR(20) DEFAULT 'Active'
);

CREATE TABLE blocks ( 
    block_id SERIAL PRIMARY KEY,
    block_name VARCHAR(10) NOT NULL,
    weight_limit DECIMAL(10, 2) not null,
	yard_id int not null,
	shape jsonb,
	type_id smallint, --để xác định block này lưu loại hàng nào
	status VARCHAR(20) DEFAULT 'Active',
	foreign key (yard_id) references yards(yard_id),
	foreign key (type_id) references cargo_types(type_id)
);

CREATE TABLE containers (
    iso_code VARCHAR(11) PRIMARY KEY,  -- Chuẩn ISO 6346 (11 ký tự)
    size_type VARCHAR(10) NOT NULL,
    category VARCHAR(20) NOT NULL,
    tare_weight DECIMAL(10, 2) not null, --trọng lượng hiện tại
	max_payload decimal(10, 2) not null,
	state varchar(20), --trạng thái: đang vận chuyển/ đang lưu kho/ đã xuất
	status VARCHAR(20) DEFAULT 'Active'
);

create table inventory_ledger(
	ledger_id UUID primary key default gen_random_uuid(),
	iso_code varchar(11) not null,
	block_id int not null,
	type_id smallint, --dùng để xác định tại thời điểm gate-in, container này đang lưu loại hàng nào
	gate_in_time timestamptz not null,
	gate_out_time timestamptz,
	status varchar(20) not null, -- Trạng thái lưu cont: Đã vào cửa, đang lưu kho, đã xuất 
	cargo_weight decimal(10,2) not null, --trọng lượng hàng
	occupied_pos jsonb, --tọa độ xyz vị trí đặt
	contract_id uuid not null,
	foreign key (iso_code) references containers(iso_code),
	foreign key (block_id) references blocks(block_id),
	foreign key (type_id) references cargo_types(type_id),
	foreign key (contract_id) references contracts(contract_id)
);



-- =========================================================================
-- 4. Nhóm Vận hành & App Tài xế (Operations & Task Dispatching)
-- =========================================================================


CREATE TABLE job_orders (
    job_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    iso_code VARCHAR(11) NOT NULL,
    driver_id UUID,                -- Tài xế được phân công
    vehicle_id INT,                -- Xe được phân công
    job_type VARCHAR(20) NOT NULL, -- GateIn, GateOut, InternalMove
    status VARCHAR(30) DEFAULT 'Pending',
    e_pod_url VARCHAR(500),        -- Link ảnh chụp biên bản/kẹp chì
    completed_at TIMESTAMPtz,
    FOREIGN KEY (iso_code) REFERENCES containers(iso_code),
    FOREIGN KEY (driver_id) REFERENCES users(user_id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id)
);