-- ============================================================================
-- TROSMART - DU LIEU MAU (6 THANG: 07/2026 - 12/2026)
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. USERS (Mat khau da bam PBKDF2-SHA256 100,000 vong + Salt)
-- Admin:    admin@trosmart.vn / Admin@123
-- Landlord: chutro@trosmart.vn / Landlord@123
-- Tenant:   nguoithue@trosmart.vn / Tenant@123
-- Tenant 2: minhtuan@trosmart.vn / Tenant@123
INSERT INTO users (id, full_name, email, phone, password_hash, password_salt, role, status, created_at) VALUES
(1, 'Quản trị viên Hệ thống', 'admin@trosmart.vn', '0901000001', 'b848531b32bb0037fdd6756872a7e43ea15ef1f709f1be75ab3f834816cf0c87', 'trosmart_salt_admin_01', 'ADMIN', 'ACTIVE', '2026-01-10 08:00:00'),
(2, 'Nguyễn Văn Minh', 'chutro@trosmart.vn', '0909123456', '4f4375ac59d0150172d19c6ec411295f17c3821660447d31158dbfaf1da6df2a', 'trosmart_salt_landlord_02', 'LANDLORD', 'ACTIVE', '2026-01-15 09:00:00'),
(3, 'Trần Thị Lan Anh', 'nguoithue@trosmart.vn', '0912345678', 'a2cb8aae902c757ee7edf1bd7921064447ed3bd4ba13a9671c3371f4f74afd09', 'trosmart_salt_tenant_03', 'TENANT', 'ACTIVE', '2026-03-01 10:00:00'),
(4, 'Lê Minh Tuấn', 'minhtuan@trosmart.vn', '0918765432', '360516ffa848589edc474c8b31002dd6f7d6eb6fb57d7fa23324058d2d8e48d5', 'trosmart_salt_tenant_04', 'TENANT', 'ACTIVE', '2026-04-01 10:00:00');

-- 2. PROPERTIES (2 Khu tro)
INSERT INTO properties (id, owner_id, name, address, ward, district, city, total_floors, electricity_price, water_price, rules, description, created_at) VALUES
(1, 2, 'Nhà Trọ Xanh - Thủ Đức', '45 Đường số 8, Khu phố 3', 'Phường Linh Trung', 'TP. Thủ Đức', 'TP. Hồ Chí Minh', 3, 3500, 18000,
'1. Giờ đóng cổng 23h30 (ra vào bằng vân tay 24/7).\n2. Giữ trật tự sau 22h00, không mở nhạc lớn.\n3. Thanh toán tiền phòng trước ngày 05 hàng tháng.\n4. Không nuôi thú cưng gây ồn, giữ vệ sinh hành lang chung.\n5. Đăng ký tạm trú đầy đủ trong vòng 7 ngày nhận phòng.',
'Khu trọ cao cấp gần Làng Đại học Quốc gia TP.HCM, camera an ninh 24/7, khóa vân tay, bãi xe rộng thoáng.', '2026-01-20 08:00:00'),
(2, 2, 'Căn Hộ Mini Sunrise - Bình Thạnh', '128 Điện Biên Phủ', 'Phường 17', 'Quận Bình Thạnh', 'TP. Hồ Chí Minh', 2, 3800, 20000,
'1. Ra vào thẻ từ thông minh 24/7.\n2. Thanh toán tiền phòng đúng hạn ngày 05 hàng tháng.\n3. Không khoan đục tường khi chưa có sự đồng ý của quản lý.\n4. Phân loại rác đúng nơi quy định tại tầng trệt.',
'Căn hộ mini đầy đủ nội thất, có thang máy, ban công thoáng mát, gần trung tâm Quận 1 và ĐH Hutech.', '2026-02-01 08:00:00');

-- 3. FLOORS (5 Tang)
INSERT INTO floors (id, property_id, floor_number, name, description) VALUES
(1, 1, 1, 'Tầng 1 - Khu Xanh', 'Gần bãi xe, tiện đi lại, phù hợp sinh viên & nhân viên văn phòng'),
(2, 1, 2, 'Tầng 2 - Khu Xanh', 'Yên tĩnh, có ban công đón nắng sáng'),
(3, 1, 3, 'Tầng 3 - Khu Xanh', 'Tầng cao thoáng mát, view công viên'),
(4, 2, 1, 'Tầng 1 - Sunrise', 'Căn hộ studio tiêu chuẩn, full nội thất'),
(5, 2, 2, 'Tầng 2 - Sunrise', 'Căn hộ ban công rộng, ánh sáng tự nhiên');

-- 4. ROOMS (16 Phong: 10 OCCUPIED, 4 AVAILABLE, 1 MAINTENANCE, 1 RESERVED)
INSERT INTO rooms (id, property_id, floor_id, room_code, name, area_m2, base_price, max_occupants, status, amenities, description, is_public_listed, image_url) VALUES
(1, 1, 1, 'A101', 'Phòng A101 - Gác lửng', 22, 3200000, 2, 'OCCUPIED', 'Máy lạnh, Gác lửng, WiFi tốc độ cao, Kệ bếp, Khóa vân tay', 'Phòng tầng 1 tiện lợi, gác lửng cao ráo.', 0, ''),
(2, 1, 1, 'A102', 'Phòng A102 - Tiêu chuẩn', 20, 3000000, 2, 'OCCUPIED', 'Máy lạnh, Quạt trần, WiFi, Kệ bếp', 'Phòng gọn gàng, sạch sẽ, gần cửa ra vào.', 0, ''),
(3, 1, 1, 'A103', 'Phòng A103 - Studio Tầng 1', 24, 3400000, 2, 'AVAILABLE', 'Máy lạnh Inverter, Tủ lạnh, Giường nệm, Bàn học, WiFi 5G', 'Phòng mới sơn sửa, đầy đủ nội thất, dọn vào ở ngay gần ĐH Quốc gia.', 1, ''),
(4, 1, 1, 'A104', 'Phòng A104 - Góc hành lang', 20, 2900000, 2, 'MAINTENANCE', 'Quạt máy, Kệ bếp, WiFi', 'Đang bảo trì hệ thống ống nước và sơn mới tường.', 0, ''),
(5, 1, 2, 'A201', 'Phòng A201 - Ban công sáng', 25, 3600000, 2, 'OCCUPIED', 'Máy lạnh, Tủ lạnh, Ban công, Giường gỗ, Tủ áo, Máy nước nóng', 'Phòng rộng có ban công phơi đồ riêng, cửa sổ lớn.', 0, ''),
(6, 1, 2, 'A202', 'Phòng A202 - Full nội thất', 25, 3600000, 2, 'OCCUPIED', 'Máy lạnh, Tủ lạnh, Giường nệm, Bàn làm việc, Máy nước nóng', 'Phòng đẹp tầng 2 yên tĩnh, đầy đủ tiện nghi.', 0, ''),
(7, 1, 2, 'A203', 'Phòng A203 - Gác lửng rộng', 24, 3500000, 3, 'OCCUPIED', 'Máy lạnh, Gác lửng, Kệ bếp, WiFi, Tủ quần áo', 'Phù hợp nhóm 2-3 bạn sinh viên ở ghép.', 0, ''),
(8, 1, 2, 'A204', 'Phòng A204 - Ban công thoáng', 26, 3800000, 2, 'AVAILABLE', 'Máy lạnh Inverter, Tủ lạnh, Ban công riêng, Máy nước nóng, Giường Queen', 'Phòng góc 2 cửa sổ siêu thoáng, ánh sáng tự nhiên cả ngày.', 1, ''),
(9, 1, 3, 'A301', 'Phòng A301 - View công viên', 24, 3500000, 2, 'OCCUPIED', 'Máy lạnh, Giường nệm, Bàn học, WiFi, Máy nước nóng', 'Tầng 3 yên tĩnh, mát mẻ, tầm nhìn xanh.', 0, ''),
(10, 1, 3, 'A302', 'Phòng A302 - Tiêu chuẩn cao', 23, 3400000, 2, 'OCCUPIED', 'Máy lạnh, Gác lửng, Kệ bếp, Tủ áo', 'Phòng thoáng, không gian làm việc thoải mái.', 0, ''),
(11, 1, 3, 'A303', 'Phòng A303 - Đã đặt cọc', 24, 3500000, 2, 'RESERVED', 'Máy lạnh, Tủ lạnh, Giường nệm, WiFi', 'Khách đã cọc giữ chỗ nhận phòng đầu tháng 01/2027.', 0, ''),
(12, 1, 3, 'A304', 'Phòng A304 - Cao cấp tầng 3', 28, 4100000, 3, 'AVAILABLE', 'Máy lạnh Inverter, Tủ lạnh 180L, Máy giặt chung, Ban công, Full nội thất', 'Phòng lớn nhất Khu Xanh, phù hợp nhân viên văn phòng hoặc cặp đôi.', 1, ''),
(13, 2, 4, 'B101', 'Studio B101 - Sunrise', 30, 5200000, 2, 'OCCUPIED', 'Máy lạnh, Tủ lạnh, Sofa, TV, Thang máy, Bếp từ', 'Căn hộ mini hiện đại ngay trung tâm Bình Thạnh.', 0, ''),
(14, 2, 4, 'B102', 'Studio B102 - Sunrise', 30, 5200000, 2, 'OCCUPIED', 'Máy lạnh, Tủ lạnh, Bếp từ, Máy nước nóng, Thang máy', 'Căn hộ tiện nghi, bảo vệ và camera 24/7.', 0, ''),
(15, 2, 5, 'B201', 'Duplex B201 - Sunrise', 35, 5800000, 3, 'OCCUPIED', 'Máy lạnh, Tủ lạnh, Ban công lớn, Bếp từ, Thang máy, Khóa từ', 'Căn hộ duplex sang trọng tầng 2, view thoáng.', 0, ''),
(16, 2, 5, 'B202', 'Studio B202 - Ban công VIP', 32, 5500000, 2, 'AVAILABLE', 'Máy lạnh Daikin, Tủ lạnh, Bếp từ, Giường nệm cao cấp, Ban công rộng, Thang máy', 'Căn hộ mới trống tại Bình Thạnh, chỉ 5 phút tới Quận 1, dọn vào ở ngay.', 1, '');

-- 5. TENANTS (11 Nguoi thue)
INSERT INTO tenants (id, user_id, full_name, cccd, dob, gender, phone, email, hometown, occupation, emergency_contact, rental_history, status) VALUES
(1, 3, 'Trần Thị Lan Anh', '079203001234', '2003-05-14', 'Nữ', '0912345678', 'nguoithue@trosmart.vn', 'Đồng Nai', 'Sinh viên ĐH CNTT', 'Trần Văn Hùng - 0912000111', 'Thuê A201 từ 03/2026 - đóng tiền đúng hạn', 'ACTIVE'),
(2, 4, 'Lê Minh Tuấn', '079201004567', '2001-08-22', 'Nam', '0918765432', 'minhtuan@trosmart.vn', 'Bình Dương', 'Kỹ sư phần mềm', 'Lê Thị Hoa - 0918000222', 'Thuê A101 từ 04/2026', 'ACTIVE'),
(3, NULL, 'Phạm Hoàng Nam', '052202008912', '2002-11-03', 'Nam', '0933456789', 'hoangnam@gmail.com', 'Bình Định', 'Sinh viên ĐH Bách Khoa', 'Phạm Văn Sơn - 0933000333', 'Thuê A102 từ 01/2026 - hợp đồng sắp hết hạn', 'ACTIVE'),
(4, NULL, 'Nguyễn Ngọc Hân', '083304002345', '2004-02-19', 'Nữ', '0944567890', 'ngochan@gmail.com', 'Bến Tre', 'Sinh viên ĐH Kinh tế - Luật', 'Nguyễn Thị Mai - 0944000444', 'Thuê A202 từ 05/2026', 'ACTIVE'),
(5, NULL, 'Võ Quốc Bảo', '048200006789', '2000-07-30', 'Nam', '0966123456', 'quocbao@gmail.com', 'Đà Nẵng', 'Nhân viên Marketing', 'Võ Văn Bình - 0966000555', 'Thuê A203 từ 01/2026', 'ACTIVE'),
(6, NULL, 'Đặng Thùy Linh', '064303003456', '2003-09-12', 'Nữ', '0977234567', 'thuylinh@gmail.com', 'Gia Lai', 'Thiết kế đồ họa', 'Đặng Văn Long - 0977000666', 'Thuê A301 từ 06/2026', 'ACTIVE'),
(7, NULL, 'Bùi Gia Huy', '075202007890', '2002-04-25', 'Nam', '0988345678', 'giahuy@gmail.com', 'Đồng Nai', 'Sinh viên năm cuối', 'Bùi Thị Lan - 0988000777', 'Thuê A302 từ 05/2026', 'ACTIVE'),
(8, NULL, 'Huỳnh Thảo Vy', '092300001122', '2000-12-08', 'Nữ', '0903456789', 'thaovy@gmail.com', 'Cần Thơ', 'Chuyên viên Nhân sự', 'Huỳnh Văn Dũng - 0903000888', 'Thuê B101 từ 04/2026', 'ACTIVE'),
(9, NULL, 'Đỗ Thanh Phong', '056199003344', '1999-03-17', 'Nam', '0905678901', 'thanhphong@gmail.com', 'Khánh Hòa', 'Kinh doanh tự do', 'Đỗ Thị Nga - 0905000999', 'Thuê B102 từ 01/2026 - có nợ tháng 12', 'ACTIVE'),
(10, NULL, 'Ngô Khánh Ngân', '079301005566', '2001-06-28', 'Nữ', '0907890123', 'khanhngan@gmail.com', 'TP. Hồ Chí Minh', 'Kế toán viên', 'Ngô Văn Tài - 0907000111', 'Thuê B201 từ 06/2026', 'ACTIVE'),
(11, NULL, 'Trương Công Vinh', '040200009988', '2000-01-15', 'Nam', '0919998877', 'congvinh@gmail.com', 'Nghệ An', 'Nhân viên IT', 'Trương Thị Hương - 0919000222', 'Đã thuê A103 từ 01/2026 đến 10/2026, đã thanh lý trả cọc đầy đủ', 'MOVED_OUT');

-- 6. CONTRACTS (10 ACTIVE + 1 TERMINATED; 3 hop dong het han trong 30 ngay toi tu 19/12/2026!)
INSERT INTO contracts (id, contract_code, room_id, tenant_id, start_date, end_date, monthly_rent, deposit_amount, payment_day, status, terms, terminated_at, refund_amount) VALUES
(1, 'HD-2026-001', 1, 2, '2026-04-01', '2027-04-01', 3200000, 3200000, 5, 'ACTIVE', 'Hợp đồng 12 tháng, đặt cọc 1 tháng tiền phòng.', NULL, 0),
(2, 'HD-2026-002', 2, 3, '2026-01-01', '2026-12-31', 3000000, 3000000, 5, 'ACTIVE', 'Hợp đồng 12 tháng, sắp hết hạn cuối tháng 12/2026.', NULL, 0),
(3, 'HD-2026-003', 5, 1, '2026-03-01', '2027-03-01', 3600000, 3600000, 5, 'ACTIVE', 'Hợp đồng 12 tháng, bao gồm nội thất cơ bản theo biên bản bàn giao.', NULL, 0),
(4, 'HD-2026-004', 6, 4, '2026-05-01', '2027-05-01', 3600000, 3600000, 5, 'ACTIVE', 'Hợp đồng 12 tháng, cọc 1 tháng.', NULL, 0),
(5, 'HD-2026-005', 7, 5, '2026-01-10', '2027-01-10', 3500000, 3500000, 5, 'ACTIVE', 'Hợp đồng 12 tháng, cần báo trước 15 ngày nếu gia hạn.', NULL, 0),
(6, 'HD-2026-006', 9, 6, '2026-06-01', '2027-06-01', 3500000, 3500000, 5, 'ACTIVE', 'Hợp đồng 12 tháng, giữ gìn nội thất phòng.', NULL, 0),
(7, 'HD-2026-007', 10, 7, '2026-05-15', '2027-05-15', 3400000, 3400000, 5, 'ACTIVE', 'Hợp đồng 12 tháng, tối đa 2 người ở.', NULL, 0),
(8, 'HD-2026-008', 13, 8, '2026-04-01', '2027-04-01', 5200000, 5200000, 5, 'ACTIVE', 'Hợp đồng căn hộ mini 12 tháng, cọc 1 tháng.', NULL, 0),
(9, 'HD-2026-009', 14, 9, '2026-01-15', '2027-01-15', 5200000, 5200000, 5, 'ACTIVE', 'Hợp đồng căn hộ mini 12 tháng, sắp hết hạn tháng 01/2027.', NULL, 0),
(10, 'HD-2026-010', 15, 10, '2026-06-01', '2027-06-01', 5800000, 5800000, 5, 'ACTIVE', 'Hợp đồng Duplex 12 tháng, bao gồm bảo trì thang máy.', NULL, 0),
(11, 'HD-2026-011', 3, 11, '2026-01-01', '2026-10-31', 3400000, 3400000, 5, 'TERMINATED', 'Đã thanh lý hợp đồng đúng hạn, hoàn trả 100% tiền cọc.', '2026-10-31 15:00:00', 3400000);

-- 7. SERVICES (Dich vu theo khu tro)
INSERT INTO services (id, property_id, code, name, unit, unit_price, pricing_type, is_active, description) VALUES
(1, 1, 'ELEC', 'Điện sinh hoạt', 'kWh', 3500, 'PER_UNIT', 1, 'Tính theo chỉ số công tơ điện riêng từng phòng'),
(2, 1, 'WATER', 'Nước máy', 'm³', 18000, 'PER_UNIT', 1, 'Tính theo đồng hồ nước riêng từng phòng'),
(3, 1, 'WIFI', 'Internet WiFi cáp quang', 'Phòng/tháng', 100000, 'PER_ROOM', 1, 'Đường truyền 300Mbps mỗi tầng 2 router'),
(4, 1, 'PARKING', 'Giữ xe máy', 'Xe/tháng', 120000, 'PER_PERSON', 1, 'Bãi xe có mái che, camera và bảo vệ'),
(5, 1, 'CLEANING', 'Vệ sinh & Rác thải', 'Phòng/tháng', 50000, 'PER_ROOM', 1, 'Thu gom rác hàng ngày, vệ sinh hành lang 2 lần/tuần'),
(6, 2, 'ELEC', 'Điện sinh hoạt', 'kWh', 3800, 'PER_UNIT', 1, 'Công tơ điện tử riêng'),
(7, 2, 'WATER', 'Nước sinh hoạt', 'm³', 20000, 'PER_UNIT', 1, 'Đồng hồ nước riêng'),
(8, 2, 'WIFI', 'Internet Fiber VIP', 'Phòng/tháng', 120000, 'PER_ROOM', 1, 'WiFi 6 tốc độ cao'),
(9, 2, 'PARKING', 'Hầm giữ xe thẻ từ', 'Xe/tháng', 150000, 'PER_PERSON', 1, 'Hầm xe thông minh ra vào thẻ từ'),
(10, 2, 'CLEANING', 'Vệ sinh & Thang máy', 'Phòng/tháng', 80000, 'PER_ROOM', 1, 'Vệ sinh chung và bảo trì thang máy định kỳ');

-- 8. CONTRACT_SERVICES (Dich vu co dinh gan voi hop dong)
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

-- 9. METER READINGS (Chi so dien nuoc 2026-10, 2026-11, 2026-12)
-- Dac biet: Phong A202 (id=6) tang dien +49.6% (115 -> 172 kWh), Phong B102 (id=14) tang dien +41.4% (140 -> 198 kWh), Phong A301 (id=9) tang nuoc +75% (8 -> 14 m3)!
INSERT INTO meter_readings (room_id, billing_month, elec_old, elec_new, elec_usage, elec_price, water_old, water_new, water_usage, water_price, recorded_by, note) VALUES
-- 2026-10
(1, '2026-10', 1100, 1210, 110, 3500, 50, 59, 9, 18000, 2, 'Ghi chỉ số định kỳ T10'),
(2, '2026-10', 980, 1075, 95, 3500, 42, 49, 7, 18000, 2, 'Ghi chỉ số định kỳ T10'),
(5, '2026-10', 1420, 1545, 125, 3500, 68, 77, 9, 18000, 2, 'Ghi chỉ số định kỳ T10'),
(6, '2026-10', 1310, 1420, 110, 3500, 60, 69, 9, 18000, 2, 'Ghi chỉ số định kỳ T10'),
(7, '2026-10', 1550, 1690, 140, 3500, 75, 87, 12, 18000, 2, 'Ghi chỉ số định kỳ T10'),
(9, '2026-10', 890, 995, 105, 3500, 38, 46, 8, 18000, 2, 'Ghi chỉ số định kỳ T10'),
(10, '2026-10', 760, 860, 100, 3500, 31, 39, 8, 18000, 2, 'Ghi chỉ số định kỳ T10'),
(13, '2026-10', 2100, 2245, 145, 3800, 95, 105, 10, 20000, 2, 'Ghi chỉ số định kỳ T10'),
(14, '2026-10', 2200, 2335, 135, 3800, 100, 110, 10, 20000, 2, 'Ghi chỉ số định kỳ T10'),
(15, '2026-10', 1800, 1965, 165, 3800, 88, 100, 12, 20000, 2, 'Ghi chỉ số định kỳ T10'),
-- 2026-11
(1, '2026-11', 1210, 1322, 112, 3500, 59, 68, 9, 18000, 2, 'Ghi chỉ số định kỳ T11'),
(2, '2026-11', 1075, 1173, 98, 3500, 49, 57, 8, 18000, 2, 'Ghi chỉ số định kỳ T11'),
(5, '2026-11', 1545, 1675, 130, 3500, 77, 86, 9, 18000, 2, 'Ghi chỉ số định kỳ T11'),
(6, '2026-11', 1420, 1535, 115, 3500, 69, 78, 9, 18000, 2, 'Ghi chỉ số định kỳ T11'),
(7, '2026-11', 1690, 1835, 145, 3500, 87, 99, 12, 18000, 2, 'Ghi chỉ số định kỳ T11'),
(9, '2026-11', 995, 1103, 108, 3500, 46, 54, 8, 18000, 2, 'Ghi chỉ số định kỳ T11'),
(10, '2026-11', 860, 965, 105, 3500, 39, 47, 8, 18000, 2, 'Ghi chỉ số định kỳ T11'),
(13, '2026-11', 2245, 2395, 150, 3800, 105, 116, 11, 20000, 2, 'Ghi chỉ số định kỳ T11'),
(14, '2026-11', 2335, 2475, 140, 3800, 110, 120, 10, 20000, 2, 'Ghi chỉ số định kỳ T11'),
(15, '2026-11', 1965, 2135, 170, 3800, 100, 113, 13, 20000, 2, 'Ghi chỉ số định kỳ T11'),
-- 2026-12 (Thang hien tai - co bat thuong dien >30% o A202 & B102, bat thuong nuoc o A301)
(1, '2026-12', 1322, 1440, 118, 3500, 68, 77, 9, 18000, 2, 'Ghi chỉ số T12'),
(2, '2026-12', 1173, 1275, 102, 3500, 57, 65, 8, 18000, 2, 'Ghi chỉ số T12'),
(5, '2026-12', 1675, 1810, 135, 3500, 86, 96, 10, 18000, 2, 'Ghi chỉ số T12 - OCR xác nhận'),
(6, '2026-12', 1535, 1707, 172, 3500, 78, 88, 10, 18000, 2, 'Cảnh báo: Điện tăng đột biến +49.6% so với T11'),
(7, '2026-12', 1835, 1990, 155, 3500, 99, 111, 12, 18000, 2, 'Ghi chỉ số T12'),
(9, '2026-12', 1103, 1215, 112, 3500, 54, 68, 14, 18000, 2, 'Cảnh báo: Nước tăng +75%, cần kiểm tra rò rỉ van'),
(10, '2026-12', 965, 1075, 110, 3500, 47, 55, 8, 18000, 2, 'Ghi chỉ số T12'),
(13, '2026-12', 2395, 2555, 160, 3800, 116, 127, 11, 20000, 2, 'Ghi chỉ số T12'),
(14, '2026-12', 2475, 2673, 198, 3800, 120, 131, 11, 20000, 2, 'Cảnh báo: Điện tăng +41.4% so với T11'),
(15, '2026-12', 2135, 2315, 180, 3800, 113, 126, 13, 20000, 2, 'Ghi chỉ số T12');

-- 10. INVOICES (Hoa don T11/2026 da thu du + Hoa don T12/2026 co 4 phong chua dong du!)
INSERT INTO invoices (id, invoice_code, contract_id, room_id, tenant_id, billing_month, room_fee, elec_fee, water_fee, service_fee, other_fee, discount, total_amount, paid_amount, debt_amount, due_date, status, note) VALUES
-- 2026-11 (PAID)
(1, 'INV-202611-A101', 1, 1, 2, '2026-11', 3200000, 392000, 162000, 270000, 0, 0, 4024000, 4024000, 0, '2026-11-10', 'PAID', 'Đã thanh toán đúng hạn'),
(2, 'INV-202611-A102', 2, 2, 3, '2026-11', 3000000, 343000, 144000, 270000, 0, 0, 3757000, 3757000, 0, '2026-11-10', 'PAID', 'Đã thanh toán'),
(3, 'INV-202611-A201', 3, 5, 1, '2026-11', 3600000, 455000, 162000, 270000, 0, 0, 4487000, 4487000, 0, '2026-11-10', 'PAID', 'Đã thanh toán qua chuyển khoản'),
(4, 'INV-202611-A202', 4, 6, 4, '2026-11', 3600000, 402500, 162000, 390000, 0, 0, 4554500, 4554500, 0, '2026-11-10', 'PAID', 'Đã thanh toán'),
(5, 'INV-202611-A203', 5, 7, 5, '2026-11', 3500000, 507500, 216000, 390000, 0, 0, 4613500, 4613500, 0, '2026-11-10', 'PAID', 'Đã thanh toán'),
(6, 'INV-202611-A301', 6, 9, 6, '2026-11', 3500000, 378000, 144000, 270000, 0, 0, 4292000, 4292000, 0, '2026-11-10', 'PAID', 'Đã thanh toán'),
(7, 'INV-202611-A302', 7, 10, 7, '2026-11', 3400000, 367500, 144000, 270000, 0, 0, 4181500, 4181500, 0, '2026-11-10', 'PAID', 'Đã thanh toán'),
(8, 'INV-202611-B101', 8, 13, 8, '2026-11', 5200000, 570000, 220000, 350000, 0, 0, 6340000, 6340000, 0, '2026-11-10', 'PAID', 'Đã thanh toán'),
(9, 'INV-202611-B102', 9, 14, 9, '2026-11', 5200000, 532000, 200000, 350000, 0, 0, 6282000, 6282000, 0, '2026-11-10', 'PAID', 'Đã thanh toán'),
(10, 'INV-202611-B201', 10, 15, 10, '2026-11', 5800000, 646000, 260000, 500000, 0, 0, 7206000, 7206000, 0, '2026-11-10', 'PAID', 'Đã thanh toán'),
-- 2026-12 (6 PAID, 1 PARTIAL, 2 UNPAID, 1 OVERDUE -> 4 phong chua dong du: A201, A202, A302, B102)
(11, 'INV-202612-A101', 1, 1, 2, '2026-12', 3200000, 413000, 162000, 270000, 0, 0, 4045000, 4045000, 0, '2026-12-10', 'PAID', 'Đã thanh toán đủ'),
(12, 'INV-202612-A102', 2, 2, 3, '2026-12', 3000000, 357000, 144000, 270000, 0, 0, 3771000, 3771000, 0, '2026-12-10', 'PAID', 'Đã thanh toán đủ'),
(13, 'INV-202612-A201', 3, 5, 1, '2026-12', 3600000, 472500, 180000, 270000, 0, 0, 4522500, 0, 4522500, '2026-12-22', 'UNPAID', 'Hóa đơn tháng 12/2026 chờ thanh toán'),
(14, 'INV-202612-A202', 4, 6, 4, '2026-12', 3600000, 602000, 180000, 390000, 0, 0, 4772000, 2500000, 2272000, '2026-12-15', 'PARTIAL', 'Khách đã thanh toán đợt 1 (2.5 triệu), còn nợ 2.272.000đ'),
(15, 'INV-202612-A203', 5, 7, 5, '2026-12', 3500000, 542500, 216000, 390000, 0, 0, 4648500, 4648500, 0, '2026-12-10', 'PAID', 'Đã thanh toán MoMo'),
(16, 'INV-202612-A301', 6, 9, 6, '2026-12', 3500000, 392000, 252000, 270000, 0, 0, 4414000, 4414000, 0, '2026-12-10', 'PAID', 'Đã thanh toán chuyển khoản'),
(17, 'INV-202612-A302', 7, 10, 7, '2026-12', 3400000, 385000, 144000, 270000, 0, 0, 4199000, 0, 4199000, '2026-12-20', 'UNPAID', 'Chưa thanh toán tháng 12'),
(18, 'INV-202612-B101', 8, 13, 8, '2026-12', 5200000, 608000, 220000, 350000, 0, 0, 6378000, 6378000, 0, '2026-12-10', 'PAID', 'Đã thanh toán VNPay'),
(19, 'INV-202612-B102', 9, 14, 9, '2026-12', 5200000, 752400, 220000, 350000, 0, 0, 6522400, 0, 6522400, '2026-12-10', 'OVERDUE', 'Quá hạn thanh toán 9 ngày - đã gửi nhắc nhở'),
(20, 'INV-202612-B201', 10, 15, 10, '2026-12', 5800000, 684000, 260000, 500000, 0, 0, 7244000, 7244000, 0, '2026-12-10', 'PAID', 'Đã thanh toán chuyển khoản');

-- 11. PAYMENTS (Lich su thanh toan)
INSERT INTO payments (payment_code, invoice_id, amount, payment_method, payment_date, reference_no, received_by, note) VALUES
('PAY-202611-001', 3, 4487000, 'BANK_TRANSFER', '2026-11-04', 'VCB-8891234', 2, 'Trần Thị Lan Anh chuyển khoản tiền phòng T11'),
('PAY-202611-002', 1, 4024000, 'BANK_TRANSFER', '2026-11-05', 'TCB-7723102', 2, 'Lê Minh Tuấn chuyển khoản T11'),
('PAY-202612-001', 11, 4045000, 'BANK_TRANSFER', '2026-12-04', 'TCB-9921401', 2, 'Chuyển khoản phòng A101 T12'),
('PAY-202612-002', 12, 3771000, 'CASH', '2026-12-05', 'CASH-1205', 2, 'Thu tiền mặt phòng A102 T12'),
('PAY-202612-003', 14, 2500000, 'MOMO', '2026-12-08', 'MOMO-551298', 2, 'Thanh toán đợt 1 phòng A202'),
('PAY-202612-004', 15, 4648500, 'MOMO', '2026-12-05', 'MOMO-551011', 2, 'Thanh toán đủ phòng A203'),
('PAY-202612-005', 16, 4414000, 'BANK_TRANSFER', '2026-12-06', 'MB-4412098', 2, 'Chuyển khoản phòng A301'),
('PAY-202612-006', 18, 6378000, 'VNPAY', '2026-12-04', 'VNP-3309122', 2, 'VNPay phòng B101'),
('PAY-202612-007', 20, 7244000, 'BANK_TRANSFER', '2026-12-05', 'ACB-6612099', 2, 'Chuyển khoản phòng B201');

-- 12. TRANSACTIONS (So quy Thu - Chi 6 thang 2026-07 -> 2026-12 cho bieu do, du bao & tro ly AI)
INSERT INTO transactions (property_id, type, category, amount, transaction_date, reference_invoice_id, description, created_by) VALUES
-- 2026-07 (Income: 46,800,000 | Expense: 11,200,000 | Profit: 35,600,000)
(1, 'INCOME', 'Tiền phòng & Dịch vụ', 28400000, '2026-07-08', NULL, 'Tổng thu Khu Xanh tháng 07/2026', 2),
(2, 'INCOME', 'Tiền phòng & Dịch vụ', 18400000, '2026-07-09', NULL, 'Tổng thu Sunrise tháng 07/2026', 2),
(1, 'EXPENSE', 'Điện nước tổng', 6200000, '2026-07-15', NULL, 'Thanh toán hóa đơn điện nước nhà nước T07', 2),
(1, 'EXPENSE', 'Internet & Vệ sinh', 2200000, '2026-07-18', NULL, 'Cước Internet cáp quang & dọn vệ sinh T07', 2),
(2, 'EXPENSE', 'Bảo trì định kỳ', 2800000, '2026-07-22', NULL, 'Bảo trì thang máy & vệ sinh máy lạnh Sunrise', 2),
-- 2026-08 (Income: 48,150,000 | Expense: 10,850,000 | Profit: 37,300,000)
(1, 'INCOME', 'Tiền phòng & Dịch vụ', 29250000, '2026-08-07', NULL, 'Tổng thu Khu Xanh tháng 08/2026', 2),
(2, 'INCOME', 'Tiền phòng & Dịch vụ', 18900000, '2026-08-08', NULL, 'Tổng thu Sunrise tháng 08/2026', 2),
(1, 'EXPENSE', 'Điện nước tổng', 6450000, '2026-08-15', NULL, 'Điện nước tổng tháng 08/2026', 2),
(1, 'EXPENSE', 'Internet & Vệ sinh', 2200000, '2026-08-18', NULL, 'Cước mạng & vệ sinh T08', 2),
(2, 'EXPENSE', 'Sửa chữa nhỏ', 2200000, '2026-08-25', NULL, 'Thay bóng đèn hành lang & ổ khóa từ', 2),
-- 2026-09 (Income: 49,300,000 | Expense: 12,100,000 | Profit: 37,200,000)
(1, 'INCOME', 'Tiền phòng & Dịch vụ', 30100000, '2026-09-08', NULL, 'Tổng thu Khu Xanh tháng 09/2026', 2),
(2, 'INCOME', 'Tiền phòng & Dịch vụ', 19200000, '2026-09-09', NULL, 'Tổng thu Sunrise tháng 09/2026', 2),
(1, 'EXPENSE', 'Điện nước tổng', 6800000, '2026-09-15', NULL, 'Điện nước tổng tháng 09/2026', 2),
(1, 'EXPENSE', 'Sửa chữa & PCCC', 3100000, '2026-09-20', NULL, 'Nạp bình chữa cháy & kiểm định PCCC', 2),
(2, 'EXPENSE', 'Internet & Thang máy', 2200000, '2026-09-22', NULL, 'Vận hành thang máy & WiFi T09', 2),
-- 2026-10 (Income: 50,450,000 | Expense: 11,450,000 | Profit: 39,000,000)
(1, 'INCOME', 'Tiền phòng & Dịch vụ', 30850000, '2026-10-08', NULL, 'Tổng thu Khu Xanh tháng 10/2026', 2),
(2, 'INCOME', 'Tiền phòng & Dịch vụ', 19600000, '2026-10-09', NULL, 'Tổng thu Sunrise tháng 10/2026', 2),
(1, 'EXPENSE', 'Điện nước tổng', 6650000, '2026-10-15', NULL, 'Điện nước tổng tháng 10/2026', 2),
(1, 'EXPENSE', 'Internet & Vệ sinh', 2300000, '2026-10-18', NULL, 'Cước mạng & vệ sinh T10', 2),
(2, 'EXPENSE', 'Bảo trì định kỳ', 2500000, '2026-10-24', NULL, 'Sơn dặm hành lang & bảo dưỡng máy bơm', 2),
-- 2026-11 (Income: 49,737,500 | Expense: 10,900,000 | Profit: 38,837,500)
(1, 'INCOME', 'Tiền phòng & Dịch vụ', 29909500, '2026-11-08', NULL, 'Tổng thu Khu Xanh tháng 11/2026 (7 phòng)', 2),
(2, 'INCOME', 'Tiền phòng & Dịch vụ', 19828000, '2026-11-09', NULL, 'Tổng thu Sunrise tháng 11/2026 (3 phòng)', 2),
(1, 'EXPENSE', 'Điện nước tổng', 6500000, '2026-11-15', NULL, 'Điện nước tổng tháng 11/2026', 2),
(1, 'EXPENSE', 'Internet & Vệ sinh', 2200000, '2026-11-18', NULL, 'Cước mạng & vệ sinh T11', 2),
(2, 'EXPENSE', 'Thang máy & Bảo vệ', 2200000, '2026-11-22', NULL, 'Phí vận hành Sunrise T11', 2),
-- 2026-12 (Income da thu: 33,000,500 | Expense: 11,650,000 | Profit tam tinh: 21,350,500)
(1, 'INCOME', 'Tiền phòng & Dịch vụ', 4045000, '2026-12-04', 11, 'Thu hóa đơn INV-202612-A101', 2),
(1, 'INCOME', 'Tiền phòng & Dịch vụ', 3771000, '2026-12-05', 12, 'Thu hóa đơn INV-202612-A102', 2),
(1, 'INCOME', 'Tiền phòng & Dịch vụ', 2500000, '2026-12-08', 14, 'Thu đợt 1 hóa đơn INV-202612-A202', 2),
(1, 'INCOME', 'Tiền phòng & Dịch vụ', 4648500, '2026-12-05', 15, 'Thu hóa đơn INV-202612-A203', 2),
(1, 'INCOME', 'Tiền phòng & Dịch vụ', 4414000, '2026-12-06', 16, 'Thu hóa đơn INV-202612-A301', 2),
(2, 'INCOME', 'Tiền phòng & Dịch vụ', 6378000, '2026-12-04', 18, 'Thu hóa đơn INV-202612-B101', 2),
(2, 'INCOME', 'Tiền phòng & Dịch vụ', 7244000, '2026-12-05', 20, 'Thu hóa đơn INV-202612-B201', 2),
(1, 'EXPENSE', 'Điện nước tổng', 6950000, '2026-12-15', NULL, 'Điện nước tổng tháng 12/2026', 2),
(1, 'EXPENSE', 'Sửa chữa phòng A104', 2500000, '2026-12-12', NULL, 'Sửa ống nước & sơn lại phòng A104', 2),
(2, 'EXPENSE', 'Internet & Thang máy', 2200000, '2026-12-16', NULL, 'Phí vận hành Sunrise T12', 2);

-- 13. MAINTENANCE REQUESTS (Su co & Sua chua)
INSERT INTO maintenance_requests (ticket_code, room_id, tenant_id, title, category, description, priority, status, estimated_cost, actual_cost, assigned_to, created_at, resolved_at) VALUES
('SC-2026-001', 5, 1, 'Máy lạnh chảy nước nhẹ ở cục lạnh', 'Điện lạnh', 'Bật máy lạnh khoảng 2 tiếng thấy nhỏ giọt nước xuống dưới góc bàn học, nhờ chú cho thợ vệ sinh ống thoát nước.', 'MEDIUM', 'IN_PROGRESS', 250000, 0, 'Thợ điện lạnh Hùng (0908111222)', '2026-12-16 09:30:00', NULL),
('SC-2026-002', 9, 6, 'Vòi sen nhà vệ sinh bị rò rỉ nước', 'Điện nước', 'Van khóa vòi sen không kín, nhỏ giọt liên tục làm tăng lượng nước tiêu thụ tháng này.', 'HIGH', 'OPEN', 300000, 0, 'Chưa phân công', '2026-12-17 18:15:00', NULL),
('SC-2026-003', 4, NULL, 'Bảo trì đường ống cấp nước và sơn lại tường', 'Xây dựng', 'Sơn mới toàn bộ phòng A104 và thay đường ống nóng lạnh trước khi cho thuê lại.', 'HIGH', 'IN_PROGRESS', 2500000, 2500000, 'Đội thợ Minh Phát', '2026-12-10 08:00:00', NULL),
('SC-2026-004', 13, 8, 'Đèn LED trần ban công bị nhấp nháy', 'Điện nước', 'Đèn ban công lúc sáng lúc tắt, nhờ thay bóng LED mới.', 'LOW', 'RESOLVED', 150000, 120000, 'Kỹ thuật viên Toàn', '2026-12-03 14:20:00', '2026-12-04 10:30:00');

-- 14. NOTIFICATIONS (Thong bao)
INSERT INTO notifications (sender_id, target_role, target_user_id, property_id, type, title, content, is_read, created_at) VALUES
(2, 'TENANT', NULL, 1, 'BILLING', 'Thông báo hóa đơn tiền phòng tháng 12/2026', 'Hóa đơn tháng 12/2026 đã được phát hành. Quý khách vui lòng kiểm tra chi tiết chỉ số điện nước và thanh toán trước hạn.', 0, '2026-12-02 08:30:00'),
(2, 'TENANT', 3, 1, 'MAINTENANCE', 'Lịch vệ sinh máy lạnh phòng A201', 'Kỹ thuật viên điện lạnh sẽ đến kiểm tra và vệ sinh máy lạnh phòng A201 vào 14h00 ngày 20/12/2026.', 0, '2026-12-17 10:00:00'),
(2, 'ALL', NULL, 1, 'RULES', 'Nhắc nhở an toàn PCCC dịp cuối năm', 'Đề nghị các phòng tắt thiết bị điện không cần thiết khi ra khỏi phòng, không sạc xe điện qua đêm tại hành lang.', 1, '2026-12-10 09:00:00'),
(1, 'LANDLORD', 2, NULL, 'ANOMALY', 'AI phát hiện 2 phòng tiêu thụ điện tăng >30%', 'Hệ thống AI phát hiện phòng A202 (+49.6%) và B102 (+41.4%) tăng điện bất thường trong tháng 12/2026. Vui lòng kiểm tra công tơ.', 0, '2026-12-18 07:30:00'),
(1, 'LANDLORD', 2, NULL, 'CONTRACT', 'Cảnh báo 3 hợp đồng sắp hết hạn trong 30 ngày', 'Các phòng A102, A203 và B102 có hợp đồng hết hạn trong vòng 30 ngày tới. Vui lòng liên hệ khách thuê để gia hạn.', 0, '2026-12-18 08:00:00');

-- 15. ASSETS (Tai san & Ban giao noi that)
INSERT INTO assets (room_id, asset_code, name, category, brand, purchase_date, purchase_price, condition, handover_status, handover_date, note) VALUES
(5, 'TS-A201-01', 'Máy lạnh Inverter 1HP', 'Điện lạnh', 'Daikin', '2025-06-01', 8900000, 'GOOD', 'HANDED_OVER', '2026-03-01', 'Kèm remote chính hãng'),
(5, 'TS-A201-02', 'Tủ lạnh 150L', 'Điện lạnh', 'Panasonic', '2025-06-01', 5400000, 'GOOD', 'HANDED_OVER', '2026-03-01', 'Hoạt động êm ái'),
(5, 'TS-A201-03', 'Giường gỗ 1m6 + Nệm cao su', 'Nội thất', 'Liên Á', '2025-06-01', 4200000, 'GOOD', 'HANDED_OVER', '2026-03-01', 'Không trầy xước'),
(5, 'TS-A201-04', 'Máy nước nóng trực tiếp', 'Điện gia dụng', 'Ariston', '2025-06-01', 2600000, 'GOOD', 'HANDED_OVER', '2026-03-01', 'Có chống giật ELCB'),
(6, 'TS-A202-01', 'Máy lạnh Inverter 1HP', 'Điện lạnh', 'LG', '2025-07-01', 8200000, 'FAIR', 'HANDED_OVER', '2026-05-01', 'Cần kiểm tra tiêu thụ điện'),
(6, 'TS-A202-02', 'Tủ lạnh 165L', 'Điện lạnh', 'Sharp', '2025-07-01', 5100000, 'GOOD', 'HANDED_OVER', '2026-05-01', 'Bình thường'),
(1, 'TS-A101-01', 'Máy lạnh 1HP', 'Điện lạnh', 'Casper', '2025-05-01', 6500000, 'GOOD', 'HANDED_OVER', '2026-04-01', 'Hoạt động tốt'),
(3, 'TS-A103-01', 'Máy lạnh Inverter 1HP', 'Điện lạnh', 'Daikin', '2026-11-01', 9100000, 'NEW', 'IN_STOCK', '', 'Mới lắp đặt cho phòng trống A103'),
(13, 'TS-B101-01', 'Smart TV 43 inch', 'Điện tử', 'Samsung', '2025-09-01', 7800000, 'GOOD', 'HANDED_OVER', '2026-04-01', 'Kèm giá treo tường'),
(13, 'TS-B101-02', 'Bếp từ đôi âm bàn', 'Gia dụng', 'Sunhouse', '2025-09-01', 3500000, 'GOOD', 'HANDED_OVER', '2026-04-01', 'Hoạt động tốt'),
(14, 'TS-B102-01', 'Máy lạnh 1.5HP', 'Điện lạnh', 'Toshiba', '2025-09-01', 10500000, 'FAIR', 'HANDED_OVER', '2026-01-15', 'Kiểm tra nguyên nhân tốn điện'),
(16, 'TS-B202-01', 'Bộ Sofa + Bàn trà cao cấp', 'Nội thất', 'IKEA', '2026-11-15', 6800000, 'NEW', 'IN_STOCK', '', 'Sẵn sàng bàn giao khách mới');

-- 16. VIEWING BOOKINGS (Dat lich xem phong truc tuyen)
INSERT INTO viewing_bookings (room_id, visitor_name, visitor_phone, visitor_email, preferred_date, preferred_time, message, status, created_at) VALUES
(3, 'Nguyễn Minh Khôi', '0902334455', 'minhkhoi@gmail.com', '2026-12-21', '10:00', 'Mình là sinh viên năm 3 muốn xem phòng A103, dự kiến dọn vào đầu tháng 1.', 'PENDING', '2026-12-18 14:20:00'),
(8, 'Lý Thanh Trúc', '0938776655', 'thanhtruc@gmail.com', '2026-12-22', '16:30', 'Mình muốn xem phòng A204 ban công, có chỗ đậu 2 xe máy không ạ?', 'CONFIRMED', '2026-12-17 19:00:00'),
(16, 'Phan Đức Anh', '0971223344', 'ducanh@gmail.com', '2026-12-20', '15:00', 'Quan tâm căn hộ Studio B202 Sunrise, muốn xem trực tiếp cuối tuần.', 'PENDING', '2026-12-18 20:10:00');

-- 17. AUDIT LOGS (Nhat ky bao mat)
INSERT INTO audit_logs (user_id, user_email, role, action, entity, entity_id, details, created_at) VALUES
(1, 'admin@trosmart.vn', 'ADMIN', 'SYSTEM_INIT', 'database', 'v1', 'Khởi tạo cơ sở dữ liệu TroSmart 17 bảng (3NF) kèm dữ liệu mẫu 6 tháng', '2026-12-01 08:00:00'),
(2, 'chutro@trosmart.vn', 'LANDLORD', 'GENERATE_INVOICES', 'invoices', '2026-12', 'Phát hành tự động 10 hóa đơn tháng 12/2026', '2026-12-02 08:15:00'),
(2, 'chutro@trosmart.vn', 'LANDLORD', 'RECORD_PAYMENT', 'payments', 'PAY-202612-007', 'Ghi nhận thanh toán 7,244,000đ cho hóa đơn INV-202612-B201', '2026-12-05 11:20:00');
