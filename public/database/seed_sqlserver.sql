-- ============================================================================
-- TROSMART - DU LIEU MAU & VIEWS CHO MICROSOFT SQL SERVER (T-SQL)
-- Tuong thich SSMS / sqlcmd (UTF-8 Unicode N'...')
-- ============================================================================
USE TroSmartDB;
GO

-- Xoa du lieu cu theo thu tu khoa ngoai de chay lap lai an toan
DELETE FROM audit_logs;
DELETE FROM viewing_bookings;
DELETE FROM assets;
DELETE FROM notifications;
DELETE FROM maintenance_requests;
DELETE FROM transactions;
DELETE FROM payments;
DELETE FROM invoices;
DELETE FROM meter_readings;
DELETE FROM contract_services;
DELETE FROM services;
DELETE FROM contracts;
DELETE FROM tenants;
DELETE FROM rooms;
DELETE FROM floors;
DELETE FROM properties;
DELETE FROM users;
GO

SET IDENTITY_INSERT dbo.users ON;
INSERT INTO users (id, full_name, email, phone, password_hash, password_salt, role, status, created_at) VALUES
(1, N'Quản trị viên Hệ thống', N'admin@trosmart.vn', N'0901000001', N'b848531b32bb0037fdd6756872a7e43ea15ef1f709f1be75ab3f834816cf0c87', N'trosmart_salt_admin_01', N'ADMIN', N'ACTIVE', N'2026-01-10 08:00:00'),
(2, N'Nguyễn Văn Minh', N'chutro@trosmart.vn', N'0909123456', N'4f4375ac59d0150172d19c6ec411295f17c3821660447d31158dbfaf1da6df2a', N'trosmart_salt_landlord_02', N'LANDLORD', N'ACTIVE', N'2026-01-15 09:00:00'),
(3, N'Trần Thị Lan Anh', N'nguoithue@trosmart.vn', N'0912345678', N'a2cb8aae902c757ee7edf1bd7921064447ed3bd4ba13a9671c3371f4f74afd09', N'trosmart_salt_tenant_03', N'TENANT', N'ACTIVE', N'2026-03-01 10:00:00'),
(4, N'Lê Minh Tuấn', N'minhtuan@trosmart.vn', N'0918765432', N'360516ffa848589edc474c8b31002dd6f7d6eb6fb57d7fa23324058d2d8e48d5', N'trosmart_salt_tenant_04', N'TENANT', N'ACTIVE', N'2026-04-01 10:00:00');
SET IDENTITY_INSERT dbo.users OFF;
GO

SET IDENTITY_INSERT dbo.properties ON;
INSERT INTO properties (id, owner_id, name, address, ward, district, city, total_floors, electricity_price, water_price, rules, description, created_at) VALUES
(1, 2, N'Nhà Trọ Xanh - Thủ Đức', N'45 Đường số 8, Khu phố 3', N'Phường Linh Trung', N'TP. Thủ Đức', N'TP. Hồ Chí Minh', 3, 3500, 18000,
N'1. Giờ đóng cổng 23h30 (ra vào bằng vân tay 24/7).\n2. Giữ trật tự sau 22h00, không mở nhạc lớn.\n3. Thanh toán tiền phòng trước ngày 05 hàng tháng.\n4. Không nuôi thú cưng gây ồn, giữ vệ sinh hành lang chung.\n5. Đăng ký tạm trú đầy đủ trong vòng 7 ngày nhận phòng.',
N'Khu trọ cao cấp gần Làng Đại học Quốc gia TP.HCM, camera an ninh 24/7, khóa vân tay, bãi xe rộng thoáng.', N'2026-01-20 08:00:00'),
(2, 2, N'Căn Hộ Mini Sunrise - Bình Thạnh', N'128 Điện Biên Phủ', N'Phường 17', N'Quận Bình Thạnh', N'TP. Hồ Chí Minh', 2, 3800, 20000,
N'1. Ra vào thẻ từ thông minh 24/7.\n2. Thanh toán tiền phòng đúng hạn ngày 05 hàng tháng.\n3. Không khoan đục tường khi chưa có sự đồng ý của quản lý.\n4. Phân loại rác đúng nơi quy định tại tầng trệt.',
N'Căn hộ mini đầy đủ nội thất, có thang máy, ban công thoáng mát, gần trung tâm Quận 1 và ĐH Hutech.', N'2026-02-01 08:00:00');
SET IDENTITY_INSERT dbo.properties OFF;
GO

SET IDENTITY_INSERT dbo.floors ON;
INSERT INTO floors (id, property_id, floor_number, name, description) VALUES
(1, 1, 1, N'Tầng 1 - Khu Xanh', N'Gần bãi xe, tiện đi lại, phù hợp sinh viên & nhân viên văn phòng'),
(2, 1, 2, N'Tầng 2 - Khu Xanh', N'Yên tĩnh, có ban công đón nắng sáng'),
(3, 1, 3, N'Tầng 3 - Khu Xanh', N'Tầng cao thoáng mát, view công viên'),
(4, 2, 1, N'Tầng 1 - Sunrise', N'Căn hộ studio tiêu chuẩn, full nội thất'),
(5, 2, 2, N'Tầng 2 - Sunrise', N'Căn hộ ban công rộng, ánh sáng tự nhiên');
SET IDENTITY_INSERT dbo.floors OFF;
GO

SET IDENTITY_INSERT dbo.rooms ON;
INSERT INTO rooms (id, property_id, floor_id, room_code, name, area_m2, base_price, max_occupants, status, amenities, description, is_public_listed, image_url) VALUES
(1, 1, 1, N'A101', N'Phòng A101 - Gác lửng', 22, 3200000, 2, N'OCCUPIED', N'Máy lạnh, Gác lửng, WiFi tốc độ cao, Kệ bếp, Khóa vân tay', N'Phòng tầng 1 tiện lợi, gác lửng cao ráo.', 0, N''),
(2, 1, 1, N'A102', N'Phòng A102 - Tiêu chuẩn', 20, 3000000, 2, N'OCCUPIED', N'Máy lạnh, Quạt trần, WiFi, Kệ bếp', N'Phòng gọn gàng, sạch sẽ, gần cửa ra vào.', 0, N''),
(3, 1, 1, N'A103', N'Phòng A103 - Studio Tầng 1', 24, 3400000, 2, N'AVAILABLE', N'Máy lạnh Inverter, Tủ lạnh, Giường nệm, Bàn học, WiFi 5G', N'Phòng mới sơn sửa, đầy đủ nội thất, dọn vào ở ngay gần ĐH Quốc gia.', 1, N''),
(4, 1, 1, N'A104', N'Phòng A104 - Góc hành lang', 20, 2900000, 2, N'MAINTENANCE', N'Quạt máy, Kệ bếp, WiFi', N'Đang bảo trì hệ thống ống nước và sơn mới tường.', 0, N''),
(5, 1, 2, N'A201', N'Phòng A201 - Ban công sáng', 25, 3600000, 2, N'OCCUPIED', N'Máy lạnh, Tủ lạnh, Ban công, Giường gỗ, Tủ áo, Máy nước nóng', N'Phòng rộng có ban công phơi đồ riêng, cửa sổ lớn.', 0, N''),
(6, 1, 2, N'A202', N'Phòng A202 - Full nội thất', 25, 3600000, 2, N'OCCUPIED', N'Máy lạnh, Tủ lạnh, Giường nệm, Bàn làm việc, Máy nước nóng', N'Phòng đẹp tầng 2 yên tĩnh, đầy đủ tiện nghi.', 0, N''),
(7, 1, 2, N'A203', N'Phòng A203 - Gác lửng rộng', 24, 3500000, 3, N'OCCUPIED', N'Máy lạnh, Gác lửng, Kệ bếp, WiFi, Tủ quần áo', N'Phù hợp nhóm 2-3 bạn sinh viên ở ghép.', 0, N''),
(8, 1, 2, N'A204', N'Phòng A204 - Ban công thoáng', 26, 3800000, 2, N'AVAILABLE', N'Máy lạnh Inverter, Tủ lạnh, Ban công riêng, Máy nước nóng, Giường Queen', N'Phòng góc 2 cửa sổ siêu thoáng, ánh sáng tự nhiên cả ngày.', 1, N''),
(9, 1, 3, N'A301', N'Phòng A301 - View công viên', 24, 3500000, 2, N'OCCUPIED', N'Máy lạnh, Giường nệm, Bàn học, WiFi, Máy nước nóng', N'Tầng 3 yên tĩnh, mát mẻ, tầm nhìn xanh.', 0, N''),
(10, 1, 3, N'A302', N'Phòng A302 - Tiêu chuẩn cao', 23, 3400000, 2, N'OCCUPIED', N'Máy lạnh, Gác lửng, Kệ bếp, Tủ áo', N'Phòng thoáng, không gian làm việc thoải mái.', 0, N''),
(11, 1, 3, N'A303', N'Phòng A303 - Đã đặt cọc', 24, 3500000, 2, N'RESERVED', N'Máy lạnh, Tủ lạnh, Giường nệm, WiFi', N'Khách đã cọc giữ chỗ nhận phòng đầu tháng 01/2027.', 0, N''),
(12, 1, 3, N'A304', N'Phòng A304 - Cao cấp tầng 3', 28, 4100000, 3, N'AVAILABLE', N'Máy lạnh Inverter, Tủ lạnh 180L, Máy giặt chung, Ban công, Full nội thất', N'Phòng lớn nhất Khu Xanh, phù hợp nhân viên văn phòng hoặc cặp đôi.', 1, N''),
(13, 2, 4, N'B101', N'Studio B101 - Sunrise', 30, 5200000, 2, N'OCCUPIED', N'Máy lạnh, Tủ lạnh, Sofa, TV, Thang máy, Bếp từ', N'Căn hộ mini hiện đại ngay trung tâm Bình Thạnh.', 0, N''),
(14, 2, 4, N'B102', N'Studio B102 - Sunrise', 30, 5200000, 2, N'OCCUPIED', N'Máy lạnh, Tủ lạnh, Bếp từ, Máy nước nóng, Thang máy', N'Căn hộ tiện nghi, bảo vệ và camera 24/7.', 0, N''),
(15, 2, 5, N'B201', N'Duplex B201 - Sunrise', 35, 5800000, 3, N'OCCUPIED', N'Máy lạnh, Tủ lạnh, Ban công lớn, Bếp từ, Thang máy, Khóa từ', N'Căn hộ duplex sang trọng tầng 2, view thoáng.', 0, N''),
(16, 2, 5, N'B202', N'Studio B202 - Ban công VIP', 32, 5500000, 2, N'AVAILABLE', N'Máy lạnh Daikin, Tủ lạnh, Bếp từ, Giường nệm cao cấp, Ban công rộng, Thang máy', N'Căn hộ mới trống tại Bình Thạnh, chỉ 5 phút tới Quận 1, dọn vào ở ngay.', 1, N'');
SET IDENTITY_INSERT dbo.rooms OFF;
GO

SET IDENTITY_INSERT dbo.tenants ON;
INSERT INTO tenants (id, user_id, full_name, cccd, dob, gender, phone, email, hometown, occupation, emergency_contact, rental_history, status) VALUES
(1, 3, N'Trần Thị Lan Anh', N'079203001234', N'2003-05-14', N'Nữ', N'0912345678', N'nguoithue@trosmart.vn', N'Đồng Nai', N'Sinh viên ĐH CNTT', N'Trần Văn Hùng - 0912000111', N'Thuê A201 từ 03/2026 - đóng tiền đúng hạn', N'ACTIVE'),
(2, 4, N'Lê Minh Tuấn', N'079201004567', N'2001-08-22', N'Nam', N'0918765432', N'minhtuan@trosmart.vn', N'Bình Dương', N'Kỹ sư phần mềm', N'Lê Thị Hoa - 0918000222', N'Thuê A101 từ 04/2026', N'ACTIVE'),
(3, NULL, N'Phạm Hoàng Nam', N'052202008912', N'2002-11-03', N'Nam', N'0933456789', N'hoangnam@gmail.com', N'Bình Định', N'Sinh viên ĐH Bách Khoa', N'Phạm Văn Sơn - 0933000333', N'Thuê A102 từ 01/2026 - hợp đồng sắp hết hạn', N'ACTIVE'),
(4, NULL, N'Nguyễn Ngọc Hân', N'083304002345', N'2004-02-19', N'Nữ', N'0944567890', N'ngochan@gmail.com', N'Bến Tre', N'Sinh viên ĐH Kinh tế - Luật', N'Nguyễn Thị Mai - 0944000444', N'Thuê A202 từ 05/2026', N'ACTIVE'),
(5, NULL, N'Võ Quốc Bảo', N'048200006789', N'2000-07-30', N'Nam', N'0966123456', N'quocbao@gmail.com', N'Đà Nẵng', N'Nhân viên Marketing', N'Võ Văn Bình - 0966000555', N'Thuê A203 từ 01/2026', N'ACTIVE'),
(6, NULL, N'Đặng Thùy Linh', N'064303003456', N'2003-09-12', N'Nữ', N'0977234567', N'thuylinh@gmail.com', N'Gia Lai', N'Thiết kế đồ họa', N'Đặng Văn Long - 0977000666', N'Thuê A301 từ 06/2026', N'ACTIVE'),
(7, NULL, N'Bùi Gia Huy', N'075202007890', N'2002-04-25', N'Nam', N'0988345678', N'giahuy@gmail.com', N'Đồng Nai', N'Sinh viên năm cuối', N'Bùi Thị Lan - 0988000777', N'Thuê A302 từ 05/2026', N'ACTIVE'),
(8, NULL, N'Huỳnh Thảo Vy', N'092300001122', N'2000-12-08', N'Nữ', N'0903456789', N'thaovy@gmail.com', N'Cần Thơ', N'Chuyên viên Nhân sự', N'Huỳnh Văn Dũng - 0903000888', N'Thuê B101 từ 04/2026', N'ACTIVE'),
(9, NULL, N'Đỗ Thanh Phong', N'056199003344', N'1999-03-17', N'Nam', N'0905678901', N'thanhphong@gmail.com', N'Khánh Hòa', N'Kinh doanh tự do', N'Đỗ Thị Nga - 0905000999', N'Thuê B102 từ 01/2026 - có nợ tháng 12', N'ACTIVE'),
(10, NULL, N'Ngô Khánh Ngân', N'079301005566', N'2001-06-28', N'Nữ', N'0907890123', N'khanhngan@gmail.com', N'TP. Hồ Chí Minh', N'Kế toán viên', N'Ngô Văn Tài - 0907000111', N'Thuê B201 từ 06/2026', N'ACTIVE'),
(11, NULL, N'Trương Công Vinh', N'040200009988', N'2000-01-15', N'Nam', N'0919998877', N'congvinh@gmail.com', N'Nghệ An', N'Nhân viên IT', N'Trương Thị Hương - 0919000222', N'Đã thuê A103 từ 01/2026 đến 10/2026, đã thanh lý trả cọc đầy đủ', N'MOVED_OUT');
SET IDENTITY_INSERT dbo.tenants OFF;
GO

SET IDENTITY_INSERT dbo.contracts ON;
INSERT INTO contracts (id, contract_code, room_id, tenant_id, start_date, end_date, monthly_rent, deposit_amount, payment_day, status, terms, terminated_at, refund_amount) VALUES
(1, N'HD-2026-001', 1, 2, N'2026-04-01', N'2027-04-01', 3200000, 3200000, 5, N'ACTIVE', N'Hợp đồng 12 tháng, đặt cọc 1 tháng tiền phòng.', NULL, 0),
(2, N'HD-2026-002', 2, 3, N'2026-01-01', N'2026-12-31', 3000000, 3000000, 5, N'ACTIVE', N'Hợp đồng 12 tháng, sắp hết hạn cuối tháng 12/2026.', NULL, 0),
(3, N'HD-2026-003', 5, 1, N'2026-03-01', N'2027-03-01', 3600000, 3600000, 5, N'ACTIVE', N'Hợp đồng 12 tháng, bao gồm nội thất cơ bản theo biên bản bàn giao.', NULL, 0),
(4, N'HD-2026-004', 6, 4, N'2026-05-01', N'2027-05-01', 3600000, 3600000, 5, N'ACTIVE', N'Hợp đồng 12 tháng, cọc 1 tháng.', NULL, 0),
(5, N'HD-2026-005', 7, 5, N'2026-01-10', N'2027-01-10', 3500000, 3500000, 5, N'ACTIVE', N'Hợp đồng 12 tháng, cần báo trước 15 ngày nếu gia hạn.', NULL, 0),
(6, N'HD-2026-006', 9, 6, N'2026-06-01', N'2027-06-01', 3500000, 3500000, 5, N'ACTIVE', N'Hợp đồng 12 tháng, giữ gìn nội thất phòng.', NULL, 0),
(7, N'HD-2026-007', 10, 7, N'2026-05-15', N'2027-05-15', 3400000, 3400000, 5, N'ACTIVE', N'Hợp đồng 12 tháng, tối đa 2 người ở.', NULL, 0),
(8, N'HD-2026-008', 13, 8, N'2026-04-01', N'2027-04-01', 5200000, 5200000, 5, N'ACTIVE', N'Hợp đồng căn hộ mini 12 tháng, cọc 1 tháng.', NULL, 0),
(9, N'HD-2026-009', 14, 9, N'2026-01-15', N'2027-01-15', 5200000, 5200000, 5, N'ACTIVE', N'Hợp đồng căn hộ mini 12 tháng, sắp hết hạn tháng 01/2027.', NULL, 0),
(10, N'HD-2026-010', 15, 10, N'2026-06-01', N'2027-06-01', 5800000, 5800000, 5, N'ACTIVE', N'Hợp đồng Duplex 12 tháng, bao gồm bảo trì thang máy.', NULL, 0),
(11, N'HD-2026-011', 3, 11, N'2026-01-01', N'2026-10-31', 3400000, 3400000, 5, N'TERMINATED', N'Đã thanh lý hợp đồng đúng hạn, hoàn trả 100% tiền cọc.', N'2026-10-31 15:00:00', 3400000);
SET IDENTITY_INSERT dbo.contracts OFF;
GO

SET IDENTITY_INSERT dbo.services ON;
INSERT INTO services (id, property_id, code, name, unit, unit_price, pricing_type, is_active, description) VALUES
(1, 1, N'ELEC', N'Điện sinh hoạt', N'kWh', 3500, N'PER_UNIT', 1, N'Tính theo chỉ số công tơ điện riêng từng phòng'),
(2, 1, N'WATER', N'Nước máy', N'm³', 18000, N'PER_UNIT', 1, N'Tính theo đồng hồ nước riêng từng phòng'),
(3, 1, N'WIFI', N'Internet WiFi cáp quang', N'Phòng/tháng', 100000, N'PER_ROOM', 1, N'Đường truyền 300Mbps mỗi tầng 2 router'),
(4, 1, N'PARKING', N'Giữ xe máy', N'Xe/tháng', 120000, N'PER_PERSON', 1, N'Bãi xe có mái che, camera và bảo vệ'),
(5, 1, N'CLEANING', N'Vệ sinh & Rác thải', N'Phòng/tháng', 50000, N'PER_ROOM', 1, N'Thu gom rác hàng ngày, vệ sinh hành lang 2 lần/tuần'),
(6, 2, N'ELEC', N'Điện sinh hoạt', N'kWh', 3800, N'PER_UNIT', 1, N'Công tơ điện tử riêng'),
(7, 2, N'WATER', N'Nước sinh hoạt', N'm³', 20000, N'PER_UNIT', 1, N'Đồng hồ nước riêng'),
(8, 2, N'WIFI', N'Internet Fiber VIP', N'Phòng/tháng', 120000, N'PER_ROOM', 1, N'WiFi 6 tốc độ cao'),
(9, 2, N'PARKING', N'Hầm giữ xe thẻ từ', N'Xe/tháng', 150000, N'PER_PERSON', 1, N'Hầm xe thông minh ra vào thẻ từ'),
(10, 2, N'CLEANING', N'Vệ sinh & Thang máy', N'Phòng/tháng', 80000, N'PER_ROOM', 1, N'Vệ sinh chung và bảo trì thang máy định kỳ');
SET IDENTITY_INSERT dbo.services OFF;
GO

INSERT INTO contract_services (contract_id, service_id, quantity, custom_price) VALUES
(1, 3, 1, NULL), (1, 4, 1, NULL), (1, 5, 1, NULL),
(2, 3, 1, NULL), (2, 4, 1, NULL), (2, 5, 1, NULL),
(3, 3, 1, NULL), (3, 4, 1, NULL), (3, 5, 1, NULL),
(4, 3, 1, NULL), (4, 4, 2, NULL), (4, 5, 1, NULL),
(5, 3, 1, NULL), (5, 4, 2, NULL), (5, 5, 1, NULL),
(6, 3, 1, NULL), (6, 4, 1, NULL), (6, 5, 1, NULL),
(7, 3, 1, NULL), (7, 4, 1, NULL), (7, 5, 1, NULL),
(8, 8, 1, NULL), (8, 9, 1, NULL), (8, 10, 1, NULL),
(9, 8, 1, NULL), (9, 9, 1, NULL), (9, 10, 1, NULL),
(10, 8, 1, NULL), (10, 9, 2, NULL), (10, 10, 1, NULL);
GO

INSERT INTO meter_readings (room_id, billing_month, elec_old, elec_new, elec_usage, elec_price, water_old, water_new, water_usage, water_price, recorded_by, note) VALUES
(1, N'2026-10', 1100, 1210, 110, 3500, 50, 59, 9, 18000, 2, N'Ghi chỉ số định kỳ T10'),
(2, N'2026-10', 980, 1075, 95, 3500, 42, 49, 7, 18000, 2, N'Ghi chỉ số định kỳ T10'),
(5, N'2026-10', 1420, 1545, 125, 3500, 68, 77, 9, 18000, 2, N'Ghi chỉ số định kỳ T10'),
(6, N'2026-10', 1310, 1420, 110, 3500, 60, 69, 9, 18000, 2, N'Ghi chỉ số định kỳ T10'),
(7, N'2026-10', 1550, 1690, 140, 3500, 75, 87, 12, 18000, 2, N'Ghi chỉ số định kỳ T10'),
(9, N'2026-10', 890, 995, 105, 3500, 38, 46, 8, 18000, 2, N'Ghi chỉ số định kỳ T10'),
(10, N'2026-10', 760, 860, 100, 3500, 31, 39, 8, 18000, 2, N'Ghi chỉ số định kỳ T10'),
(13, N'2026-10', 2100, 2245, 145, 3800, 95, 105, 10, 20000, 2, N'Ghi chỉ số định kỳ T10'),
(14, N'2026-10', 2200, 2335, 135, 3800, 100, 110, 10, 20000, 2, N'Ghi chỉ số định kỳ T10'),
(15, N'2026-10', 1800, 1965, 165, 3800, 88, 100, 12, 20000, 2, N'Ghi chỉ số định kỳ T10'),
(1, N'2026-11', 1210, 1322, 112, 3500, 59, 68, 9, 18000, 2, N'Ghi chỉ số định kỳ T11'),
(2, N'2026-11', 1075, 1173, 98, 3500, 49, 57, 8, 18000, 2, N'Ghi chỉ số định kỳ T11'),
(5, N'2026-11', 1545, 1675, 130, 3500, 77, 86, 9, 18000, 2, N'Ghi chỉ số định kỳ T11'),
(6, N'2026-11', 1420, 1535, 115, 3500, 69, 78, 9, 18000, 2, N'Ghi chỉ số định kỳ T11'),
(7, N'2026-11', 1690, 1835, 145, 3500, 87, 99, 12, 18000, 2, N'Ghi chỉ số định kỳ T11'),
(9, N'2026-11', 995, 1103, 108, 3500, 46, 54, 8, 18000, 2, N'Ghi chỉ số định kỳ T11'),
(10, N'2026-11', 860, 965, 105, 3500, 39, 47, 8, 18000, 2, N'Ghi chỉ số định kỳ T11'),
(13, N'2026-11', 2245, 2395, 150, 3800, 105, 116, 11, 20000, 2, N'Ghi chỉ số định kỳ T11'),
(14, N'2026-11', 2335, 2475, 140, 3800, 110, 120, 10, 20000, 2, N'Ghi chỉ số định kỳ T11'),
(15, N'2026-11', 1965, 2135, 170, 3800, 100, 113, 13, 20000, 2, N'Ghi chỉ số định kỳ T11'),
(1, N'2026-12', 1322, 1440, 118, 3500, 68, 77, 9, 18000, 2, N'Ghi chỉ số T12'),
(2, N'2026-12', 1173, 1275, 102, 3500, 57, 65, 8, 18000, 2, N'Ghi chỉ số T12'),
(5, N'2026-12', 1675, 1810, 135, 3500, 86, 96, 10, 18000, 2, N'Ghi chỉ số T12 - OCR xác nhận'),
(6, N'2026-12', 1535, 1707, 172, 3500, 78, 88, 10, 18000, 2, N'Cảnh báo: Điện tăng đột biến +49.6% so với T11'),
(7, N'2026-12', 1835, 1990, 155, 3500, 99, 111, 12, 18000, 2, N'Ghi chỉ số T12'),
(9, N'2026-12', 1103, 1215, 112, 3500, 54, 68, 14, 18000, 2, N'Cảnh báo: Nước tăng +75%, cần kiểm tra rò rỉ van'),
(10, N'2026-12', 965, 1075, 110, 3500, 47, 55, 8, 18000, 2, N'Ghi chỉ số T12'),
(13, N'2026-12', 2395, 2555, 160, 3800, 116, 127, 11, 20000, 2, N'Ghi chỉ số T12'),
(14, N'2026-12', 2475, 2673, 198, 3800, 120, 131, 11, 20000, 2, N'Cảnh báo: Điện tăng +41.4% so với T11'),
(15, N'2026-12', 2135, 2315, 180, 3800, 113, 126, 13, 20000, 2, N'Ghi chỉ số T12');
GO

SET IDENTITY_INSERT dbo.invoices ON;
INSERT INTO invoices (id, invoice_code, contract_id, room_id, tenant_id, billing_month, room_fee, elec_fee, water_fee, service_fee, other_fee, discount, total_amount, paid_amount, debt_amount, due_date, status, note) VALUES
(1, N'INV-202611-A101', 1, 1, 2, N'2026-11', 3200000, 392000, 162000, 270000, 0, 0, 4024000, 4024000, 0, N'2026-11-10', N'PAID', N'Đã thanh toán đúng hạn'),
(2, N'INV-202611-A102', 2, 2, 3, N'2026-11', 3000000, 343000, 144000, 270000, 0, 0, 3757000, 3757000, 0, N'2026-11-10', N'PAID', N'Đã thanh toán'),
(3, N'INV-202611-A201', 3, 5, 1, N'2026-11', 3600000, 455000, 162000, 270000, 0, 0, 4487000, 4487000, 0, N'2026-11-10', N'PAID', N'Đã thanh toán qua chuyển khoản'),
(4, N'INV-202611-A202', 4, 6, 4, N'2026-11', 3600000, 402500, 162000, 390000, 0, 0, 4554500, 4554500, 0, N'2026-11-10', N'PAID', N'Đã thanh toán'),
(5, N'INV-202611-A203', 5, 7, 5, N'2026-11', 3500000, 507500, 216000, 390000, 0, 0, 4613500, 4613500, 0, N'2026-11-10', N'PAID', N'Đã thanh toán'),
(6, N'INV-202611-A301', 6, 9, 6, N'2026-11', 3500000, 378000, 144000, 270000, 0, 0, 4292000, 4292000, 0, N'2026-11-10', N'PAID', N'Đã thanh toán'),
(7, N'INV-202611-A302', 7, 10, 7, N'2026-11', 3400000, 367500, 144000, 270000, 0, 0, 4181500, 4181500, 0, N'2026-11-10', N'PAID', N'Đã thanh toán'),
(8, N'INV-202611-B101', 8, 13, 8, N'2026-11', 5200000, 570000, 220000, 350000, 0, 0, 6340000, 6340000, 0, N'2026-11-10', N'PAID', N'Đã thanh toán'),
(9, N'INV-202611-B102', 9, 14, 9, N'2026-11', 5200000, 532000, 200000, 350000, 0, 0, 6282000, 6282000, 0, N'2026-11-10', N'PAID', N'Đã thanh toán'),
(10, N'INV-202611-B201', 10, 15, 10, N'2026-11', 5800000, 646000, 260000, 500000, 0, 0, 7206000, 7206000, 0, N'2026-11-10', N'PAID', N'Đã thanh toán'),
(11, N'INV-202612-A101', 1, 1, 2, N'2026-12', 3200000, 413000, 162000, 270000, 0, 0, 4045000, 4045000, 0, N'2026-12-10', N'PAID', N'Đã thanh toán đủ'),
(12, N'INV-202612-A102', 2, 2, 3, N'2026-12', 3000000, 357000, 144000, 270000, 0, 0, 3771000, 3771000, 0, N'2026-12-10', N'PAID', N'Đã thanh toán đủ'),
(13, N'INV-202612-A201', 3, 5, 1, N'2026-12', 3600000, 472500, 180000, 270000, 0, 0, 4522500, 0, 4522500, N'2026-12-22', N'UNPAID', N'Hóa đơn tháng 12/2026 chờ thanh toán'),
(14, N'INV-202612-A202', 4, 6, 4, N'2026-12', 3600000, 602000, 180000, 390000, 0, 0, 4772000, 2500000, 2272000, N'2026-12-15', N'PARTIAL', N'Khách đã thanh toán đợt 1 (2.5 triệu), còn nợ 2.272.000đ'),
(15, N'INV-202612-A203', 5, 7, 5, N'2026-12', 3500000, 542500, 216000, 390000, 0, 0, 4648500, 4648500, 0, N'2026-12-10', N'PAID', N'Đã thanh toán MoMo'),
(16, N'INV-202612-A301', 6, 9, 6, N'2026-12', 3500000, 392000, 252000, 270000, 0, 0, 4414000, 4414000, 0, N'2026-12-10', N'PAID', N'Đã thanh toán chuyển khoản'),
(17, N'INV-202612-A302', 7, 10, 7, N'2026-12', 3400000, 385000, 144000, 270000, 0, 0, 4199000, 0, 4199000, N'2026-12-20', N'UNPAID', N'Chưa thanh toán tháng 12'),
(18, N'INV-202612-B101', 8, 13, 8, N'2026-12', 5200000, 608000, 220000, 350000, 0, 0, 6378000, 6378000, 0, N'2026-12-10', N'PAID', N'Đã thanh toán VNPay'),
(19, N'INV-202612-B102', 9, 14, 9, N'2026-12', 5200000, 752400, 220000, 350000, 0, 0, 6522400, 0, 6522400, N'2026-12-10', N'OVERDUE', N'Quá hạn thanh toán 9 ngày - đã gửi nhắc nhở'),
(20, N'INV-202612-B201', 10, 15, 10, N'2026-12', 5800000, 684000, 260000, 500000, 0, 0, 7244000, 7244000, 0, N'2026-12-10', N'PAID', N'Đã thanh toán chuyển khoản');
SET IDENTITY_INSERT dbo.invoices OFF;
GO

INSERT INTO payments (payment_code, invoice_id, amount, payment_method, payment_date, reference_no, received_by, note) VALUES
(N'PAY-202611-001', 3, 4487000, N'BANK_TRANSFER', N'2026-11-04', N'VCB-8891234', 2, N'Trần Thị Lan Anh chuyển khoản tiền phòng T11'),
(N'PAY-202611-002', 1, 4024000, N'BANK_TRANSFER', N'2026-11-05', N'TCB-7723102', 2, N'Lê Minh Tuấn chuyển khoản T11'),
(N'PAY-202612-001', 11, 4045000, N'BANK_TRANSFER', N'2026-12-04', N'TCB-9921401', 2, N'Chuyển khoản phòng A101 T12'),
(N'PAY-202612-002', 12, 3771000, N'CASH', N'2026-12-05', N'CASH-1205', 2, N'Thu tiền mặt phòng A102 T12'),
(N'PAY-202612-003', 14, 2500000, N'MOMO', N'2026-12-08', N'MOMO-551298', 2, N'Thanh toán đợt 1 phòng A202'),
(N'PAY-202612-004', 15, 4648500, N'MOMO', N'2026-12-05', N'MOMO-551011', 2, N'Thanh toán đủ phòng A203'),
(N'PAY-202612-005', 16, 4414000, N'BANK_TRANSFER', N'2026-12-06', N'MB-4412098', 2, N'Chuyển khoản phòng A301'),
(N'PAY-202612-006', 18, 6378000, N'VNPAY', N'2026-12-04', N'VNP-3309122', 2, N'VNPay phòng B101'),
(N'PAY-202612-007', 20, 7244000, N'BANK_TRANSFER', N'2026-12-05', N'ACB-6612099', 2, N'Chuyển khoản phòng B201');
GO

INSERT INTO transactions (property_id, type, category, amount, transaction_date, reference_invoice_id, description, created_by) VALUES
(1, N'INCOME', N'Tiền phòng & Dịch vụ', 28400000, N'2026-07-08', NULL, N'Tổng thu Khu Xanh tháng 07/2026', 2),
(2, N'INCOME', N'Tiền phòng & Dịch vụ', 18400000, N'2026-07-09', NULL, N'Tổng thu Sunrise tháng 07/2026', 2),
(1, N'EXPENSE', N'Điện nước tổng', 6200000, N'2026-07-15', NULL, N'Thanh toán hóa đơn điện nước nhà nước T07', 2),
(1, N'EXPENSE', N'Internet & Vệ sinh', 2200000, N'2026-07-18', NULL, N'Cước Internet cáp quang & dọn vệ sinh T07', 2),
(2, N'EXPENSE', N'Bảo trì định kỳ', 2800000, N'2026-07-22', NULL, N'Bảo trì thang máy & vệ sinh máy lạnh Sunrise', 2),
(1, N'INCOME', N'Tiền phòng & Dịch vụ', 29250000, N'2026-08-07', NULL, N'Tổng thu Khu Xanh tháng 08/2026', 2),
(2, N'INCOME', N'Tiền phòng & Dịch vụ', 18900000, N'2026-08-08', NULL, N'Tổng thu Sunrise tháng 08/2026', 2),
(1, N'EXPENSE', N'Điện nước tổng', 6450000, N'2026-08-15', NULL, N'Điện nước tổng tháng 08/2026', 2),
(1, N'EXPENSE', N'Internet & Vệ sinh', 2200000, N'2026-08-18', NULL, N'Cước mạng & vệ sinh T08', 2),
(2, N'EXPENSE', N'Sửa chữa nhỏ', 2200000, N'2026-08-25', NULL, N'Thay bóng đèn hành lang & ổ khóa từ', 2),
(1, N'INCOME', N'Tiền phòng & Dịch vụ', 30100000, N'2026-09-08', NULL, N'Tổng thu Khu Xanh tháng 09/2026', 2),
(2, N'INCOME', N'Tiền phòng & Dịch vụ', 19200000, N'2026-09-09', NULL, N'Tổng thu Sunrise tháng 09/2026', 2),
(1, N'EXPENSE', N'Điện nước tổng', 6800000, N'2026-09-15', NULL, N'Điện nước tổng tháng 09/2026', 2),
(1, N'EXPENSE', N'Sửa chữa & PCCC', 3100000, N'2026-09-20', NULL, N'Nạp bình chữa cháy & kiểm định PCCC', 2),
(2, N'EXPENSE', N'Internet & Thang máy', 2200000, N'2026-09-22', NULL, N'Vận hành thang máy & WiFi T09', 2),
(1, N'INCOME', N'Tiền phòng & Dịch vụ', 30850000, N'2026-10-08', NULL, N'Tổng thu Khu Xanh tháng 10/2026', 2),
(2, N'INCOME', N'Tiền phòng & Dịch vụ', 19600000, N'2026-10-09', NULL, N'Tổng thu Sunrise tháng 10/2026', 2),
(1, N'EXPENSE', N'Điện nước tổng', 6650000, N'2026-10-15', NULL, N'Điện nước tổng tháng 10/2026', 2),
(1, N'EXPENSE', N'Internet & Vệ sinh', 2300000, N'2026-10-18', NULL, N'Cước mạng & vệ sinh T10', 2),
(2, N'EXPENSE', N'Bảo trì định kỳ', 2500000, N'2026-10-24', NULL, N'Sơn dặm hành lang & bảo dưỡng máy bơm', 2),
(1, N'INCOME', N'Tiền phòng & Dịch vụ', 29909500, N'2026-11-08', NULL, N'Tổng thu Khu Xanh tháng 11/2026 (7 phòng)', 2),
(2, N'INCOME', N'Tiền phòng & Dịch vụ', 19828000, N'2026-11-09', NULL, N'Tổng thu Sunrise tháng 11/2026 (3 phòng)', 2),
(1, N'EXPENSE', N'Điện nước tổng', 6500000, N'2026-11-15', NULL, N'Điện nước tổng tháng 11/2026', 2),
(1, N'EXPENSE', N'Internet & Vệ sinh', 2200000, N'2026-11-18', NULL, N'Cước mạng & vệ sinh T11', 2),
(2, N'EXPENSE', N'Thang máy & Bảo vệ', 2200000, N'2026-11-22', NULL, N'Phí vận hành Sunrise T11', 2),
(1, N'INCOME', N'Tiền phòng & Dịch vụ', 4045000, N'2026-12-04', 11, N'Thu hóa đơn INV-202612-A101', 2),
(1, N'INCOME', N'Tiền phòng & Dịch vụ', 3771000, N'2026-12-05', 12, N'Thu hóa đơn INV-202612-A102', 2),
(1, N'INCOME', N'Tiền phòng & Dịch vụ', 2500000, N'2026-12-08', 14, N'Thu đợt 1 hóa đơn INV-202612-A202', 2),
(1, N'INCOME', N'Tiền phòng & Dịch vụ', 4648500, N'2026-12-05', 15, N'Thu hóa đơn INV-202612-A203', 2),
(1, N'INCOME', N'Tiền phòng & Dịch vụ', 4414000, N'2026-12-06', 16, N'Thu hóa đơn INV-202612-A301', 2),
(2, N'INCOME', N'Tiền phòng & Dịch vụ', 6378000, N'2026-12-04', 18, N'Thu hóa đơn INV-202612-B101', 2),
(2, N'INCOME', N'Tiền phòng & Dịch vụ', 7244000, N'2026-12-05', 20, N'Thu hóa đơn INV-202612-B201', 2),
(1, N'EXPENSE', N'Điện nước tổng', 6950000, N'2026-12-15', NULL, N'Điện nước tổng tháng 12/2026', 2),
(1, N'EXPENSE', N'Sửa chữa phòng A104', 2500000, N'2026-12-12', NULL, N'Sửa ống nước & sơn lại phòng A104', 2),
(2, N'EXPENSE', N'Internet & Thang máy', 2200000, N'2026-12-16', NULL, N'Phí vận hành Sunrise T12', 2);
GO

INSERT INTO maintenance_requests (ticket_code, room_id, tenant_id, title, category, description, priority, status, estimated_cost, actual_cost, assigned_to, created_at, resolved_at) VALUES
(N'SC-2026-001', 5, 1, N'Máy lạnh chảy nước nhẹ ở cục lạnh', N'Điện lạnh', N'Bật máy lạnh khoảng 2 tiếng thấy nhỏ giọt nước xuống dưới góc bàn học, nhờ chú cho thợ vệ sinh ống thoát nước.', N'MEDIUM', N'IN_PROGRESS', 250000, 0, N'Thợ điện lạnh Hùng (0908111222)', N'2026-12-16 09:30:00', NULL),
(N'SC-2026-002', 9, 6, N'Vòi sen nhà vệ sinh bị rò rỉ nước', N'Điện nước', N'Van khóa vòi sen không kín, nhỏ giọt liên tục làm tăng lượng nước tiêu thụ tháng này.', N'HIGH', N'OPEN', 300000, 0, N'Chưa phân công', N'2026-12-17 18:15:00', NULL),
(N'SC-2026-003', 4, NULL, N'Bảo trì đường ống cấp nước và sơn lại tường', N'Xây dựng', N'Sơn mới toàn bộ phòng A104 và thay đường ống nóng lạnh trước khi cho thuê lại.', N'HIGH', N'IN_PROGRESS', 2500000, 2500000, N'Đội thợ Minh Phát', N'2026-12-10 08:00:00', NULL),
(N'SC-2026-004', 13, 8, N'Đèn LED trần ban công bị nhấp nháy', N'Điện nước', N'Đèn ban công lúc sáng lúc tắt, nhờ thay bóng LED mới.', N'LOW', N'RESOLVED', 150000, 120000, N'Kỹ thuật viên Toàn', N'2026-12-03 14:20:00', N'2026-12-04 10:30:00');
GO

INSERT INTO notifications (sender_id, target_role, target_user_id, property_id, type, title, content, is_read, created_at) VALUES
(2, N'TENANT', NULL, 1, N'BILLING', N'Thông báo hóa đơn tiền phòng tháng 12/2026', N'Hóa đơn tháng 12/2026 đã được phát hành. Quý khách vui lòng kiểm tra chi tiết chỉ số điện nước và thanh toán trước hạn.', 0, N'2026-12-02 08:30:00'),
(2, N'TENANT', 3, 1, N'MAINTENANCE', N'Lịch vệ sinh máy lạnh phòng A201', N'Kỹ thuật viên điện lạnh sẽ đến kiểm tra và vệ sinh máy lạnh phòng A201 vào 14h00 ngày 20/12/2026.', 0, N'2026-12-17 10:00:00'),
(2, N'ALL', NULL, 1, N'RULES', N'Nhắc nhở an toàn PCCC dịp cuối năm', N'Đề nghị các phòng tắt thiết bị điện không cần thiết khi ra khỏi phòng, không sạc xe điện qua đêm tại hành lang.', 1, N'2026-12-10 09:00:00'),
(1, N'LANDLORD', 2, NULL, N'ANOMALY', N'AI phát hiện 2 phòng tiêu thụ điện tăng >30%', N'Hệ thống AI phát hiện phòng A202 (+49.6%) và B102 (+41.4%) tăng điện bất thường trong tháng 12/2026. Vui lòng kiểm tra công tơ.', 0, N'2026-12-18 07:30:00'),
(1, N'LANDLORD', 2, NULL, N'CONTRACT', N'Cảnh báo 3 hợp đồng sắp hết hạn trong 30 ngày', N'Các phòng A102, A203 và B102 có hợp đồng hết hạn trong vòng 30 ngày tới. Vui lòng liên hệ khách thuê để gia hạn.', 0, N'2026-12-18 08:00:00');
GO

INSERT INTO assets (room_id, asset_code, name, category, brand, purchase_date, purchase_price, condition, handover_status, handover_date, note) VALUES
(5, N'TS-A201-01', N'Máy lạnh Inverter 1HP', N'Điện lạnh', N'Daikin', N'2025-06-01', 8900000, N'GOOD', N'HANDED_OVER', N'2026-03-01', N'Kèm remote chính hãng'),
(5, N'TS-A201-02', N'Tủ lạnh 150L', N'Điện lạnh', N'Panasonic', N'2025-06-01', 5400000, N'GOOD', N'HANDED_OVER', N'2026-03-01', N'Hoạt động êm ái'),
(5, N'TS-A201-03', N'Giường gỗ 1m6 + Nệm cao su', N'Nội thất', N'Liên Á', N'2025-06-01', 4200000, N'GOOD', N'HANDED_OVER', N'2026-03-01', N'Không trầy xước'),
(5, N'TS-A201-04', N'Máy nước nóng trực tiếp', N'Điện gia dụng', N'Ariston', N'2025-06-01', 2600000, N'GOOD', N'HANDED_OVER', N'2026-03-01', N'Có chống giật ELCB'),
(6, N'TS-A202-01', N'Máy lạnh Inverter 1HP', N'Điện lạnh', N'LG', N'2025-07-01', 8200000, N'FAIR', N'HANDED_OVER', N'2026-05-01', N'Cần kiểm tra tiêu thụ điện'),
(6, N'TS-A202-02', N'Tủ lạnh 165L', N'Điện lạnh', N'Sharp', N'2025-07-01', 5100000, N'GOOD', N'HANDED_OVER', N'2026-05-01', N'Bình thường'),
(1, N'TS-A101-01', N'Máy lạnh 1HP', N'Điện lạnh', N'Casper', N'2025-05-01', 6500000, N'GOOD', N'HANDED_OVER', N'2026-04-01', N'Hoạt động tốt'),
(3, N'TS-A103-01', N'Máy lạnh Inverter 1HP', N'Điện lạnh', N'Daikin', N'2026-11-01', 9100000, N'NEW', N'IN_STOCK', N'', N'Mới lắp đặt cho phòng trống A103'),
(13, N'TS-B101-01', N'Smart TV 43 inch', N'Điện tử', N'Samsung', N'2025-09-01', 7800000, N'GOOD', N'HANDED_OVER', N'2026-04-01', N'Kèm giá treo tường'),
(13, N'TS-B101-02', N'Bếp từ đôi âm bàn', N'Gia dụng', N'Sunhouse', N'2025-09-01', 3500000, N'GOOD', N'HANDED_OVER', N'2026-04-01', N'Hoạt động tốt'),
(14, N'TS-B102-01', N'Máy lạnh 1.5HP', N'Điện lạnh', N'Toshiba', N'2025-09-01', 10500000, N'FAIR', N'HANDED_OVER', N'2026-01-15', N'Kiểm tra nguyên nhân tốn điện'),
(16, N'TS-B202-01', N'Bộ Sofa + Bàn trà cao cấp', N'Nội thất', N'IKEA', N'2026-11-15', 6800000, N'NEW', N'IN_STOCK', N'', N'Sẵn sàng bàn giao khách mới');
GO

INSERT INTO viewing_bookings (room_id, visitor_name, visitor_phone, visitor_email, preferred_date, preferred_time, message, status, created_at) VALUES
(3, N'Nguyễn Minh Khôi', N'0902334455', N'minhkhoi@gmail.com', N'2026-12-21', N'10:00', N'Mình là sinh viên năm 3 muốn xem phòng A103, dự kiến dọn vào đầu tháng 1.', N'PENDING', N'2026-12-18 14:20:00'),
(8, N'Lý Thanh Trúc', N'0938776655', N'thanhtruc@gmail.com', N'2026-12-22', N'16:30', N'Mình muốn xem phòng A204 ban công, có chỗ đậu 2 xe máy không ạ?', N'CONFIRMED', N'2026-12-17 19:00:00'),
(16, N'Phan Đức Anh', N'0971223344', N'ducanh@gmail.com', N'2026-12-20', N'15:00', N'Quan tâm căn hộ Studio B202 Sunrise, muốn xem trực tiếp cuối tuần.', N'PENDING', N'2026-12-18 20:10:00');
GO

INSERT INTO audit_logs (user_id, user_email, role, action, entity, entity_id, details, created_at) VALUES
(1, N'admin@trosmart.vn', N'ADMIN', N'SYSTEM_INIT', N'database', N'v1', N'Khởi tạo cơ sở dữ liệu TroSmart 17 bảng (3NF) kèm dữ liệu mẫu 6 tháng', N'2026-12-01 08:00:00'),
(2, N'chutro@trosmart.vn', N'LANDLORD', N'GENERATE_INVOICES', N'invoices', N'2026-12', N'Phát hành tự động 10 hóa đơn tháng 12/2026', N'2026-12-02 08:15:00'),
(2, N'chutro@trosmart.vn', N'LANDLORD', N'RECORD_PAYMENT', N'payments', N'PAY-202612-007', N'Ghi nhận thanh toán 7,244,000đ cho hóa đơn INV-202612-B201', N'2026-12-05 11:20:00');
GO

-- ============================================================================
-- 3 SQL VIEWS PHUC VU BAO CAO & TRO LY AI (T-SQL)
-- ============================================================================
CREATE OR ALTER VIEW dbo.v_room_overview AS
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
FROM dbo.rooms r
JOIN dbo.properties p ON r.property_id = p.id
JOIN dbo.floors f ON r.floor_id = f.id
LEFT JOIN dbo.contracts c ON c.room_id = r.id AND c.status = N'ACTIVE'
LEFT JOIN dbo.tenants t ON c.tenant_id = t.id;
GO

CREATE OR ALTER VIEW dbo.v_monthly_finance AS
SELECT
  CONVERT(CHAR(7), transaction_date, 120) AS [month],
  SUM(CASE WHEN type = N'INCOME' THEN amount ELSE 0 END) AS total_income,
  SUM(CASE WHEN type = N'EXPENSE' THEN amount ELSE 0 END) AS total_expense,
  SUM(CASE WHEN type = N'INCOME' THEN amount ELSE -amount END) AS net_profit
FROM dbo.transactions
GROUP BY CONVERT(CHAR(7), transaction_date, 120);
GO

CREATE OR ALTER VIEW dbo.v_unpaid_invoices AS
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
FROM dbo.invoices i
JOIN dbo.rooms r ON i.room_id = r.id
JOIN dbo.properties p ON r.property_id = p.id
JOIN dbo.tenants t ON i.tenant_id = t.id
WHERE i.status IN (N'UNPAID', N'PARTIAL', N'OVERDUE');
GO
