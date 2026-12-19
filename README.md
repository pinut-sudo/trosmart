# TroSmart — Ứng dụng Web Quản lý Nhà trọ Thông minh (Tích hợp SQL Tương tác & AI)

> **Đề tài môn Lập trình Web:** Xây dựng ứng dụng web quản lý nhà trọ đầy đủ **14 phân hệ cốt lõi**, **7 chức năng nâng cao**, **5 tính năng Trí tuệ nhân tạo (AI)** và **SQL Studio tương tác trực tiếp** trên cơ sở dữ liệu quan hệ 17 bảng chuẩn 3NF.

---

## 1. Tài khoản Demo trình diễn (3 Vai trò RBAC)

| Vai trò | Email | Mật khẩu | Phạm vi quyền hạn |
|---|---|---|---|
| **Quản trị viên (Admin)** | `admin@trosmart.vn` | `Admin@123` | Toàn quyền hệ thống, quản trị tài khoản, đổi vai trò & nhật ký bảo mật (`audit_logs`) |
| **Chủ nhà trọ (Landlord)** | `chutro@trosmart.vn` | `Landlord@123` | Quản lý khu trọ, phòng, người thuê, hợp đồng, hóa đơn, thu chi, báo cáo AI & SQL Studio |
| **Người thuê (Tenant)** | `nguoithue@trosmart.vn` | `Tenant@123` | Tra cứu phòng `A201`, hợp đồng, chỉ số điện nước, hóa đơn, thanh toán & báo sự cố (cô lập dữ liệu cá nhân) |

---

## 2. Thư viện & Dự án Mã nguồn mở trên GitHub được kế thừa

| Thư viện / Dự án GitHub | Vai trò trong hệ thống |
|---|---|
| [`vercel/next.js`](https://github.com/vercel/next.js) | Framework React App Router tối ưu SSR/CSR và triển khai 1-click lên Vercel |
| [`sql-js/sql.js`](https://github.com/sql-js/sql.js) | Động cơ SQLite biên dịch sang WebAssembly chạy truy vấn SQL thực tế & lưu bền vững qua IndexedDB |
| [`naptha/tesseract.js`](https://github.com/naptha/tesseract.js) | AI OCR nhận diện ký tự số trên ảnh chụp đồng hồ điện, nước trực tiếp trên trình duyệt |
| [`recharts/recharts`](https://github.com/recharts/recharts) | Biểu đồ thống kê doanh thu, chi phí, lợi nhuận, tỷ lệ lấp đầy & đường dự báo AI |
| [`SheetJS/sheetjs`](https://github.com/SheetJS/sheetjs) (`xlsx`) | Xuất báo cáo & hóa đơn ra tệp Excel (`.xlsx`) nhiều sheet |
| [`parallax/jsPDF`](https://github.com/parallax/jsPDF) + [`jspdf-autotable`](https://github.com/simonbengtsson/jsPDF-AutoTable) | Xuất hóa đơn tiền phòng và báo cáo thống kê ra định dạng PDF chuyên nghiệp |
| [`colinhacks/zod`](https://github.com/colinhacks/zod) | Kiểm tra tính hợp lệ dữ liệu đầu vào (SĐT Việt Nam, CCCD, chỉ số mới ≥ cũ, ngày kết thúc > ngày bắt đầu) |
| [`tailwindlabs/tailwindcss`](https://github.com/tailwindlabs/tailwindcss) + [`lucide-icons/lucide`](https://github.com/lucide-icons/lucide) | Giao diện Responsive hiện đại tương thích tốt trên Desktop, Tablet và Điện thoại |

---

## 3. Đáp ứng đầy đủ 14 Phân hệ chính, 7 Nâng cao & 5 Tính năng AI

### 14 Phân hệ cốt lõi
1. **Tài khoản**: Đăng ký, đăng nhập, khôi phục mật khẩu qua mã OTP 6 số, băm mật khẩu `PBKDF2-SHA256` (100,000 vòng + salt), token ký `HMAC-SHA256`, phân quyền RBAC.
2. **Khu trọ**: Quản lý đa khu trọ, tòa nhà, tầng, đơn giá điện nước mặc định và nội quy.
3. **Phòng trọ**: CRUD phòng, tìm kiếm, lọc trạng thái (`AVAILABLE`, `OCCUPIED`, `RESERVED`, `MAINTENANCE`), đăng tin công khai.
4. **Người thuê**: Hồ sơ cá nhân, CCCD (unique), liên hệ khẩn cấp và lịch sử thuê.
5. **Hợp đồng**: Lập hợp đồng mới (tự động chuyển phòng sang `OCCUPIED`), gia hạn `+6T`, thanh lý tính hoàn cọc & trả phòng.
6. **Dịch vụ**: Cấu hình điện, nước, Internet, giữ xe, vệ sinh, thang máy theo đơn vị tính.
7. **Điện nước**: Tự động lấy chỉ số cũ tháng trước, tính tiêu thụ & thành tiền, kiểm tra hợp lệ `mới >= cũ`.
8. **Hóa đơn**: Tự động lập hóa đơn hàng loạt theo kỳ, xem chi tiết, in trực tiếp (`@media print`) và xuất PDF/Excel.
9. **Thanh toán**: Ghi nhận thanh toán toàn phần hoặc nhiều đợt (`PARTIAL`/`PAID`), theo dõi công nợ, tự động ghi phiếu Thu.
10. **Thu chi**: Sổ quỹ doanh thu, chi phí, lợi nhuận ròng theo tháng & khu trọ.
11. **Sự cố**: Người thuê báo lỗi; chủ trọ phân công thợ, cập nhật tiến độ và tự động hạch toán chi phí sửa chữa.
12. **Thông báo**: Phát thông báo tiền phòng, bảo trì, nội quy và đồng bộ thời gian thực qua `BroadcastChannel`.
13. **Báo cáo thống kê**: Biểu đồ doanh thu, lợi nhuận, tỷ lệ lấp đầy, công nợ & xuất Excel/PDF.
14. **Tài sản**: Quản lý thiết bị, nội thất phòng, giá trị mua, tình trạng và bàn giao.

### 7 Chức năng nâng cao
- Sơ đồ phòng trọ trực quan theo từng tầng (mã màu theo trạng thái).
- Cảnh báo tự động hợp đồng sắp hết hạn trong vòng 30 ngày.
- Cổng đăng tin & tìm kiếm phòng trống công khai ngay tại trang chủ `/`.
- Đặt lịch xem phòng trực tuyến (tự động báo real-time tới Chủ trọ).
- Thông báo thời gian thực đa tab qua `BroadcastChannel` + bộ đếm badge trực tiếp.
- Xuất báo cáo & hóa đơn ra Excel (`.xlsx`) và PDF (`.pdf`).
- Giao diện Responsive thích ứng hoàn hảo trên màn hình điện thoại di động.

### 5 Tính năng Trí tuệ nhân tạo (AI)
1. **Chatbot AI**: Giải đáp 24/7 về phòng trống, giá thuê, nội quy, bảng giá dịch vụ và hóa đơn cá nhân.
2. **OCR đọc đồng hồ (`Tesseract.js`)**: Quét ảnh đồng hồ điện/nước thật hoặc bấm tạo ảnh mẫu kiểm thử OCR ngay trong ứng dụng.
3. **Phát hiện bất thường**: Tự động cảnh báo phòng có mức tiêu thụ điện/nước tăng >30% so với tháng trước (`A202 +49.6%`, `B102 +41.4%`, `A301 nước +75%`).
4. **Dự báo AI**: Mô hình hồi quy tuyến tính (OLS) kết hợp yếu tố mùa vụ dự báo doanh thu, lợi nhuận và tỷ lệ phòng trống 6 tháng tới.
5. **Trợ lý AI (Natural Language → SQL)**: Dịch câu hỏi tiếng Việt sang câu truy vấn SQL thật, thực thi trên SQLite và hiển thị bảng dữ liệu + câu SQL minh bạch.

---

## 4. Cơ sở dữ liệu SQL & Sơ đồ ERD
- Xem chi tiết sơ đồ ERD và từ điển dữ liệu tại [`database/ERD.md`](./database/ERD.md).
- Kịch bản chuẩn SQLite / ANSI SQL: [`database/schema.sql`](./database/schema.sql) và [`database/seed.sql`](./database/seed.sql).
- Kịch bản Microsoft SQL Server (T-SQL cho SSMS): [`database/schema_sqlserver.sql`](./database/schema_sqlserver.sql).
- Trong ứng dụng: mở mục **SQL Studio & ERD** (`/dashboard/sql-studio`) để chạy SQL trực tiếp, khám phá 17 bảng, xem sơ đồ ERD trực quan, tải xuống `.sqlite` / `.sql` hoặc khôi phục dữ liệu mẫu.

---

## 5. Hướng dẫn cài đặt & Chạy cục bộ (Local)

```bash
# 1. Cài đặt thư viện
npm install

# 2. Chạy môi trường phát triển
npm run dev
# Truy cập: http://localhost:3000

# 3. Kiểm tra TypeScript & Build Production
npm run typecheck
npm run build
npm run start
```

## 6. Triển khai lên Vercel
Dự án được thiết kế **Zero-Config cho Vercel**: toàn bộ động cơ SQLite WebAssembly (`/public/sql-wasm.wasm`) và dữ liệu mẫu chạy mượt mà không cần cấu hình biến môi trường bên ngoài. Chỉ cần kết nối kho GitHub với Vercel và nhấn **Deploy**.
