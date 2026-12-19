-- ============================================================================
-- TROSMART - HE THONG QUAN LY NHA TRO THONG MINH
-- Database Schema (SQLite / ANSI SQL - Normalized 3NF, 17 Tables + 3 Views)
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Tai khoan & Phan quyen (RBAC)
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'LANDLORD', 'TENANT')),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'LOCKED')),
  reset_token TEXT,
  reset_expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Khu tro / Toa nha
CREATE TABLE IF NOT EXISTS properties (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  ward TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT 'TP. Hồ Chí Minh',
  total_floors INTEGER NOT NULL DEFAULT 1 CHECK (total_floors >= 1),
  electricity_price REAL NOT NULL DEFAULT 3500 CHECK (electricity_price >= 0),
  water_price REAL NOT NULL DEFAULT 18000 CHECK (water_price >= 0),
  rules TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE RESTRICT
);

-- 3. Tang trong khu tro
CREATE TABLE IF NOT EXISTS floors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER NOT NULL,
  floor_number INTEGER NOT NULL CHECK (floor_number >= 1),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  UNIQUE (property_id, floor_number),
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
);

-- 4. Phong tro
CREATE TABLE IF NOT EXISTS rooms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER NOT NULL,
  floor_id INTEGER NOT NULL,
  room_code TEXT NOT NULL,
  name TEXT NOT NULL,
  area_m2 REAL NOT NULL CHECK (area_m2 > 0),
  base_price REAL NOT NULL CHECK (base_price >= 0),
  max_occupants INTEGER NOT NULL DEFAULT 2 CHECK (max_occupants >= 1),
  status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'RESERVED')),
  amenities TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  is_public_listed INTEGER NOT NULL DEFAULT 1 CHECK (is_public_listed IN (0, 1)),
  image_url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (property_id, room_code),
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  FOREIGN KEY (floor_id) REFERENCES floors(id) ON DELETE CASCADE
);

-- 5. Nguoi thue tro
CREATE TABLE IF NOT EXISTS tenants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  full_name TEXT NOT NULL,
  cccd TEXT NOT NULL UNIQUE,
  dob TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL DEFAULT 'Khác' CHECK (gender IN ('Nam', 'Nữ', 'Khác')),
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  hometown TEXT NOT NULL DEFAULT '',
  occupation TEXT NOT NULL DEFAULT '',
  emergency_contact TEXT NOT NULL DEFAULT '',
  rental_history TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'MOVED_OUT', 'POTENTIAL')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 6. Hop dong thue phong
CREATE TABLE IF NOT EXISTS contracts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_code TEXT NOT NULL UNIQUE,
  room_id INTEGER NOT NULL,
  tenant_id INTEGER NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  monthly_rent REAL NOT NULL CHECK (monthly_rent >= 0),
  deposit_amount REAL NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  payment_day INTEGER NOT NULL DEFAULT 5 CHECK (payment_day BETWEEN 1 AND 28),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'EXPIRED', 'TERMINATED')),
  terms TEXT NOT NULL DEFAULT '',
  terminated_at TEXT,
  refund_amount REAL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (end_date > start_date),
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE RESTRICT,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT
);

-- 7. Dich vu (Dien, Nuoc, Internet, Giu xe, Ve sinh...)
CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  unit_price REAL NOT NULL CHECK (unit_price >= 0),
  pricing_type TEXT NOT NULL DEFAULT 'PER_ROOM' CHECK (pricing_type IN ('PER_UNIT', 'PER_ROOM', 'PER_PERSON')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  description TEXT NOT NULL DEFAULT '',
  UNIQUE (property_id, code),
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
);

-- 8. Dich vu ap dung theo hop dong
CREATE TABLE IF NOT EXISTS contract_services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL,
  service_id INTEGER NOT NULL,
  quantity REAL NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  custom_price REAL,
  UNIQUE (contract_id, service_id),
  FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
);

-- 9. Chi so dien nuoc hang thang
CREATE TABLE IF NOT EXISTS meter_readings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id INTEGER NOT NULL,
  billing_month TEXT NOT NULL, -- YYYY-MM
  elec_old REAL NOT NULL CHECK (elec_old >= 0),
  elec_new REAL NOT NULL CHECK (elec_new >= elec_old),
  elec_usage REAL NOT NULL CHECK (elec_usage >= 0),
  elec_price REAL NOT NULL CHECK (elec_price >= 0),
  water_old REAL NOT NULL CHECK (water_old >= 0),
  water_new REAL NOT NULL CHECK (water_new >= water_old),
  water_usage REAL NOT NULL CHECK (water_usage >= 0),
  water_price REAL NOT NULL CHECK (water_price >= 0),
  ocr_image_name TEXT NOT NULL DEFAULT '',
  ocr_confidence REAL DEFAULT 0,
  recorded_by INTEGER,
  recorded_at TEXT NOT NULL DEFAULT (datetime('now')),
  note TEXT NOT NULL DEFAULT '',
  UNIQUE (room_id, billing_month),
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL
);

-- 10. Hoa don hang thang
CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_code TEXT NOT NULL UNIQUE,
  contract_id INTEGER NOT NULL,
  room_id INTEGER NOT NULL,
  tenant_id INTEGER NOT NULL,
  billing_month TEXT NOT NULL, -- YYYY-MM
  room_fee REAL NOT NULL DEFAULT 0 CHECK (room_fee >= 0),
  elec_fee REAL NOT NULL DEFAULT 0 CHECK (elec_fee >= 0),
  water_fee REAL NOT NULL DEFAULT 0 CHECK (water_fee >= 0),
  service_fee REAL NOT NULL DEFAULT 0 CHECK (service_fee >= 0),
  other_fee REAL NOT NULL DEFAULT 0,
  discount REAL NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total_amount REAL NOT NULL CHECK (total_amount >= 0),
  paid_amount REAL NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  debt_amount REAL NOT NULL DEFAULT 0 CHECK (debt_amount >= 0),
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'UNPAID' CHECK (status IN ('UNPAID', 'PARTIAL', 'PAID', 'OVERDUE')),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (contract_id, billing_month),
  FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE RESTRICT,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE RESTRICT,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT
);

-- 11. Thanh toan hoa don
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  payment_code TEXT NOT NULL UNIQUE,
  invoice_id INTEGER NOT NULL,
  amount REAL NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('CASH', 'BANK_TRANSFER', 'MOMO', 'VNPAY')),
  payment_date TEXT NOT NULL,
  reference_no TEXT NOT NULL DEFAULT '',
  received_by INTEGER,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
  FOREIGN KEY (received_by) REFERENCES users(id) ON DELETE SET NULL
);

-- 12. So quy Thu - Chi
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
  category TEXT NOT NULL,
  amount REAL NOT NULL CHECK (amount > 0),
  transaction_date TEXT NOT NULL,
  reference_invoice_id INTEGER,
  description TEXT NOT NULL DEFAULT '',
  created_by INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  FOREIGN KEY (reference_invoice_id) REFERENCES invoices(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- 13. Su co & Yeu cau sua chua
CREATE TABLE IF NOT EXISTS maintenance_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_code TEXT NOT NULL UNIQUE,
  room_id INTEGER NOT NULL,
  tenant_id INTEGER,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Khác',
  description TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
  estimated_cost REAL NOT NULL DEFAULT 0 CHECK (estimated_cost >= 0),
  actual_cost REAL NOT NULL DEFAULT 0 CHECK (actual_cost >= 0),
  assigned_to TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE SET NULL
);

-- 14. Thong bao he thong (Real-time)
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sender_id INTEGER,
  target_role TEXT NOT NULL DEFAULT 'ALL' CHECK (target_role IN ('ALL', 'ADMIN', 'LANDLORD', 'TENANT')),
  target_user_id INTEGER,
  property_id INTEGER,
  type TEXT NOT NULL DEFAULT 'GENERAL' CHECK (type IN ('BILLING', 'MAINTENANCE', 'RULES', 'CONTRACT', 'ANOMALY', 'BOOKING', 'GENERAL')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  is_read INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
);

-- 15. Tai san & Ban giao noi that
CREATE TABLE IF NOT EXISTS assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id INTEGER NOT NULL,
  asset_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Nội thất',
  brand TEXT NOT NULL DEFAULT '',
  purchase_date TEXT NOT NULL DEFAULT '',
  purchase_price REAL NOT NULL DEFAULT 0 CHECK (purchase_price >= 0),
  condition TEXT NOT NULL DEFAULT 'GOOD' CHECK (condition IN ('NEW', 'GOOD', 'FAIR', 'DAMAGED', 'BROKEN')),
  handover_status TEXT NOT NULL DEFAULT 'HANDED_OVER' CHECK (handover_status IN ('HANDED_OVER', 'RETURNED', 'IN_STOCK', 'REPAIRING')),
  handover_date TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

-- 16. Dat lich xem phong truc tuyen
CREATE TABLE IF NOT EXISTS viewing_bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id INTEGER NOT NULL,
  visitor_name TEXT NOT NULL,
  visitor_phone TEXT NOT NULL,
  visitor_email TEXT NOT NULL DEFAULT '',
  preferred_date TEXT NOT NULL,
  preferred_time TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

-- 17. Nhat ky bao mat (Audit Logs)
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  user_email TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================================
-- INDEXES TOI UU HIEU NANG TRUY VAN
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_rooms_property_floor ON rooms(property_id, floor_id);
CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status);
CREATE INDEX IF NOT EXISTS idx_contracts_room_status ON contracts(room_id, status);
CREATE INDEX IF NOT EXISTS idx_contracts_end_date ON contracts(end_date);
CREATE INDEX IF NOT EXISTS idx_meter_room_month ON meter_readings(room_id, billing_month);
CREATE INDEX IF NOT EXISTS idx_invoices_month_status ON invoices(billing_month, status);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant ON invoices(tenant_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date_type ON transactions(transaction_date, type);
CREATE INDEX IF NOT EXISTS idx_maintenance_room_status ON maintenance_requests(room_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_target ON notifications(target_role, target_user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_assets_room ON assets(room_id);

-- ============================================================================
-- SQL VIEWS PHUC VU BAO CAO & TRO LY AI
-- ============================================================================
CREATE VIEW IF NOT EXISTS v_room_overview AS
SELECT
  r.id AS room_id,
  r.room_code,
  r.name AS room_name,
  p.id AS property_id,
  p.name AS property_name,
  f.floor_number,
  f.name AS floor_name,
  r.area_m2,
  r.base_price,
  r.status,
  r.is_public_listed,
  c.id AS active_contract_id,
  c.contract_code,
  c.end_date AS contract_end_date,
  t.id AS tenant_id,
  t.full_name AS tenant_name,
  t.phone AS tenant_phone
FROM rooms r
JOIN properties p ON r.property_id = p.id
JOIN floors f ON r.floor_id = f.id
LEFT JOIN contracts c ON c.room_id = r.id AND c.status = 'ACTIVE'
LEFT JOIN tenants t ON c.tenant_id = t.id;

CREATE VIEW IF NOT EXISTS v_monthly_finance AS
SELECT
  substr(transaction_date, 1, 7) AS month,
  SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END) AS total_income,
  SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END) AS total_expense,
  SUM(CASE WHEN type = 'INCOME' THEN amount ELSE -amount END) AS net_profit
FROM transactions
GROUP BY substr(transaction_date, 1, 7)
ORDER BY month ASC;

CREATE VIEW IF NOT EXISTS v_unpaid_invoices AS
SELECT
  i.id AS invoice_id,
  i.invoice_code,
  i.billing_month,
  r.room_code,
  p.name AS property_name,
  t.full_name AS tenant_name,
  t.phone AS tenant_phone,
  i.total_amount,
  i.paid_amount,
  i.debt_amount,
  i.due_date,
  i.status
FROM invoices i
JOIN rooms r ON i.room_id = r.id
JOIN properties p ON r.property_id = p.id
JOIN tenants t ON i.tenant_id = t.id
WHERE i.status IN ('UNPAID', 'PARTIAL', 'OVERDUE');
