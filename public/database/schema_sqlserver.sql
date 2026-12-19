-- ============================================================================
-- TROSMART - MICROSOFT SQL SERVER (T-SQL) SCHEMA
-- Dung de import truc tiep vao SQL Server Management Studio (SSMS)
-- ============================================================================

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'TroSmartDB')
BEGIN
    CREATE DATABASE TroSmartDB;
END
GO
USE TroSmartDB;
GO

CREATE TABLE users (
    id INT IDENTITY(1,1) PRIMARY KEY,
    full_name NVARCHAR(120) NOT NULL,
    email NVARCHAR(150) NOT NULL UNIQUE,
    phone NVARCHAR(20) NOT NULL,
    password_hash NVARCHAR(256) NOT NULL,
    password_salt NVARCHAR(128) NOT NULL,
    role NVARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'LANDLORD', 'TENANT')),
    status NVARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'LOCKED')),
    reset_token NVARCHAR(64) NULL,
    reset_expires_at DATETIME2 NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE properties (
    id INT IDENTITY(1,1) PRIMARY KEY,
    owner_id INT NOT NULL REFERENCES users(id),
    name NVARCHAR(150) NOT NULL,
    address NVARCHAR(255) NOT NULL,
    ward NVARCHAR(100) NOT NULL DEFAULT N'',
    district NVARCHAR(100) NOT NULL DEFAULT N'',
    city NVARCHAR(100) NOT NULL DEFAULT N'TP. Hồ Chí Minh',
    total_floors INT NOT NULL DEFAULT 1 CHECK (total_floors >= 1),
    electricity_price DECIMAL(12,2) NOT NULL DEFAULT 3500 CHECK (electricity_price >= 0),
    water_price DECIMAL(12,2) NOT NULL DEFAULT 18000 CHECK (water_price >= 0),
    rules NVARCHAR(MAX) NOT NULL DEFAULT N'',
    description NVARCHAR(MAX) NOT NULL DEFAULT N'',
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE floors (
    id INT IDENTITY(1,1) PRIMARY KEY,
    property_id INT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    floor_number INT NOT NULL CHECK (floor_number >= 1),
    name NVARCHAR(80) NOT NULL,
    description NVARCHAR(255) NOT NULL DEFAULT N'',
    CONSTRAINT UQ_floors_prop_num UNIQUE (property_id, floor_number)
);

CREATE TABLE rooms (
    id INT IDENTITY(1,1) PRIMARY KEY,
    property_id INT NOT NULL REFERENCES properties(id),
    floor_id INT NOT NULL REFERENCES floors(id),
    room_code NVARCHAR(30) NOT NULL,
    name NVARCHAR(100) NOT NULL,
    area_m2 DECIMAL(8,2) NOT NULL CHECK (area_m2 > 0),
    base_price DECIMAL(12,2) NOT NULL CHECK (base_price >= 0),
    max_occupants INT NOT NULL DEFAULT 2 CHECK (max_occupants >= 1),
    status NVARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'RESERVED')),
    amenities NVARCHAR(500) NOT NULL DEFAULT N'',
    description NVARCHAR(MAX) NOT NULL DEFAULT N'',
    is_public_listed BIT NOT NULL DEFAULT 1,
    image_url NVARCHAR(500) NOT NULL DEFAULT N'',
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    CONSTRAINT UQ_rooms_prop_code UNIQUE (property_id, room_code)
);

CREATE TABLE tenants (
    id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NULL REFERENCES users(id),
    full_name NVARCHAR(120) NOT NULL,
    cccd NVARCHAR(20) NOT NULL UNIQUE,
    dob DATE NULL,
    gender NVARCHAR(10) NOT NULL DEFAULT N'Khác',
    phone NVARCHAR(20) NOT NULL,
    email NVARCHAR(150) NOT NULL DEFAULT N'',
    hometown NVARCHAR(200) NOT NULL DEFAULT N'',
    occupation NVARCHAR(120) NOT NULL DEFAULT N'',
    emergency_contact NVARCHAR(150) NOT NULL DEFAULT N'',
    rental_history NVARCHAR(MAX) NOT NULL DEFAULT N'',
    status NVARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'MOVED_OUT', 'POTENTIAL')),
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE contracts (
    id INT IDENTITY(1,1) PRIMARY KEY,
    contract_code NVARCHAR(40) NOT NULL UNIQUE,
    room_id INT NOT NULL REFERENCES rooms(id),
    tenant_id INT NOT NULL REFERENCES tenants(id),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    monthly_rent DECIMAL(12,2) NOT NULL CHECK (monthly_rent >= 0),
    deposit_amount DECIMAL(12,2) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
    payment_day INT NOT NULL DEFAULT 5 CHECK (payment_day BETWEEN 1 AND 28),
    status NVARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'EXPIRED', 'TERMINATED')),
    terms NVARCHAR(MAX) NOT NULL DEFAULT N'',
    terminated_at DATETIME2 NULL,
    refund_amount DECIMAL(12,2) DEFAULT 0,
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    CONSTRAINT CK_contracts_dates CHECK (end_date > start_date)
);

CREATE TABLE services (
    id INT IDENTITY(1,1) PRIMARY KEY,
    property_id INT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    code NVARCHAR(30) NOT NULL,
    name NVARCHAR(100) NOT NULL,
    unit NVARCHAR(30) NOT NULL,
    unit_price DECIMAL(12,2) NOT NULL CHECK (unit_price >= 0),
    pricing_type NVARCHAR(20) NOT NULL DEFAULT 'PER_ROOM' CHECK (pricing_type IN ('PER_UNIT', 'PER_ROOM', 'PER_PERSON')),
    is_active BIT NOT NULL DEFAULT 1,
    description NVARCHAR(255) NOT NULL DEFAULT N'',
    CONSTRAINT UQ_services_prop_code UNIQUE (property_id, code)
);

CREATE TABLE contract_services (
    id INT IDENTITY(1,1) PRIMARY KEY,
    contract_id INT NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
    service_id INT NOT NULL REFERENCES services(id),
    quantity DECIMAL(8,2) NOT NULL DEFAULT 1 CHECK (quantity >= 0),
    custom_price DECIMAL(12,2) NULL,
    CONSTRAINT UQ_contract_service UNIQUE (contract_id, service_id)
);

CREATE TABLE meter_readings (
    id INT IDENTITY(1,1) PRIMARY KEY,
    room_id INT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    billing_month CHAR(7) NOT NULL,
    elec_old DECIMAL(10,2) NOT NULL CHECK (elec_old >= 0),
    elec_new DECIMAL(10,2) NOT NULL,
    elec_usage DECIMAL(10,2) NOT NULL CHECK (elec_usage >= 0),
    elec_price DECIMAL(12,2) NOT NULL CHECK (elec_price >= 0),
    water_old DECIMAL(10,2) NOT NULL CHECK (water_old >= 0),
    water_new DECIMAL(10,2) NOT NULL,
    water_usage DECIMAL(10,2) NOT NULL CHECK (water_usage >= 0),
    water_price DECIMAL(12,2) NOT NULL CHECK (water_price >= 0),
    ocr_image_name NVARCHAR(255) NOT NULL DEFAULT N'',
    ocr_confidence DECIMAL(5,2) DEFAULT 0,
    recorded_by INT NULL REFERENCES users(id),
    recorded_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    note NVARCHAR(500) NOT NULL DEFAULT N'',
    CONSTRAINT UQ_meter_room_month UNIQUE (room_id, billing_month),
    CONSTRAINT CK_meter_elec CHECK (elec_new >= elec_old),
    CONSTRAINT CK_meter_water CHECK (water_new >= water_old)
);

CREATE TABLE invoices (
    id INT IDENTITY(1,1) PRIMARY KEY,
    invoice_code NVARCHAR(40) NOT NULL UNIQUE,
    contract_id INT NOT NULL REFERENCES contracts(id),
    room_id INT NOT NULL REFERENCES rooms(id),
    tenant_id INT NOT NULL REFERENCES tenants(id),
    billing_month CHAR(7) NOT NULL,
    room_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
    elec_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
    water_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
    service_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
    other_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
    discount DECIMAL(12,2) NOT NULL DEFAULT 0,
    total_amount DECIMAL(12,2) NOT NULL CHECK (total_amount >= 0),
    paid_amount DECIMAL(12,2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
    debt_amount DECIMAL(12,2) NOT NULL DEFAULT 0 CHECK (debt_amount >= 0),
    due_date DATE NOT NULL,
    status NVARCHAR(20) NOT NULL DEFAULT 'UNPAID' CHECK (status IN ('UNPAID', 'PARTIAL', 'PAID', 'OVERDUE')),
    note NVARCHAR(500) NOT NULL DEFAULT N'',
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    CONSTRAINT UQ_invoice_contract_month UNIQUE (contract_id, billing_month)
);

CREATE TABLE payments (
    id INT IDENTITY(1,1) PRIMARY KEY,
    payment_code NVARCHAR(40) NOT NULL UNIQUE,
    invoice_id INT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    amount DECIMAL(12,2) NOT NULL CHECK (amount > 0),
    payment_method NVARCHAR(30) NOT NULL CHECK (payment_method IN ('CASH', 'BANK_TRANSFER', 'MOMO', 'VNPAY')),
    payment_date DATE NOT NULL,
    reference_no NVARCHAR(100) NOT NULL DEFAULT N'',
    received_by INT NULL REFERENCES users(id),
    note NVARCHAR(500) NOT NULL DEFAULT N'',
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE transactions (
    id INT IDENTITY(1,1) PRIMARY KEY,
    property_id INT NOT NULL REFERENCES properties(id),
    type NVARCHAR(20) NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
    category NVARCHAR(80) NOT NULL,
    amount DECIMAL(12,2) NOT NULL CHECK (amount > 0),
    transaction_date DATE NOT NULL,
    reference_invoice_id INT NULL REFERENCES invoices(id),
    description NVARCHAR(500) NOT NULL DEFAULT N'',
    created_by INT NULL REFERENCES users(id),
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE maintenance_requests (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ticket_code NVARCHAR(40) NOT NULL UNIQUE,
    room_id INT NOT NULL REFERENCES rooms(id),
    tenant_id INT NULL REFERENCES tenants(id),
    title NVARCHAR(200) NOT NULL,
    category NVARCHAR(80) NOT NULL DEFAULT N'Khác',
    description NVARCHAR(MAX) NOT NULL,
    priority NVARCHAR(20) NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    status NVARCHAR(20) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
    estimated_cost DECIMAL(12,2) NOT NULL DEFAULT 0,
    actual_cost DECIMAL(12,2) NOT NULL DEFAULT 0,
    assigned_to NVARCHAR(120) NOT NULL DEFAULT N'',
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    resolved_at DATETIME2 NULL
);

CREATE TABLE notifications (
    id INT IDENTITY(1,1) PRIMARY KEY,
    sender_id INT NULL REFERENCES users(id),
    target_role NVARCHAR(20) NOT NULL DEFAULT 'ALL',
    target_user_id INT NULL REFERENCES users(id),
    property_id INT NULL REFERENCES properties(id),
    type NVARCHAR(30) NOT NULL DEFAULT 'GENERAL',
    title NVARCHAR(200) NOT NULL,
    content NVARCHAR(MAX) NOT NULL,
    is_read BIT NOT NULL DEFAULT 0,
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE assets (
    id INT IDENTITY(1,1) PRIMARY KEY,
    room_id INT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    asset_code NVARCHAR(40) NOT NULL UNIQUE,
    name NVARCHAR(120) NOT NULL,
    category NVARCHAR(80) NOT NULL DEFAULT N'Nội thất',
    brand NVARCHAR(80) NOT NULL DEFAULT N'',
    purchase_date DATE NULL,
    purchase_price DECIMAL(12,2) NOT NULL DEFAULT 0,
    condition NVARCHAR(20) NOT NULL DEFAULT 'GOOD',
    handover_status NVARCHAR(20) NOT NULL DEFAULT 'HANDED_OVER',
    handover_date DATE NULL,
    note NVARCHAR(500) NOT NULL DEFAULT N''
);

CREATE TABLE viewing_bookings (
    id INT IDENTITY(1,1) PRIMARY KEY,
    room_id INT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    visitor_name NVARCHAR(120) NOT NULL,
    visitor_phone NVARCHAR(20) NOT NULL,
    visitor_email NVARCHAR(150) NOT NULL DEFAULT N'',
    preferred_date DATE NOT NULL,
    preferred_time NVARCHAR(20) NOT NULL,
    message NVARCHAR(500) NOT NULL DEFAULT N'',
    status NVARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE audit_logs (
    id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NULL REFERENCES users(id),
    user_email NVARCHAR(150) NOT NULL DEFAULT N'',
    role NVARCHAR(20) NOT NULL DEFAULT N'',
    action NVARCHAR(80) NOT NULL,
    entity NVARCHAR(80) NOT NULL,
    entity_id NVARCHAR(40) NOT NULL DEFAULT N'',
    details NVARCHAR(MAX) NOT NULL DEFAULT N'',
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);
GO
