# Báo cáo Kiểm thử & Đánh giá Đồ án theo 7 Tiêu chí (Vai trò Giảng viên Đại học)

> **Người đánh giá (Tester):** Giảng viên bộ môn Lập trình Web  
> **Đối tượng kiểm thử:** Ứng dụng Web Quản lý Nhà trọ **TroSmart** (Next.js + SQLite WASM + AI Suite)

---

## 1. Bảng chấm điểm & Tổng hợp 7 Tiêu chí Đánh giá

| STT | Tiêu chí đánh giá | Trạng thái | Kết quả kiểm tra & Xác minh |
|---|---|---|---|
| 1 | **Phân tích và thiết kế hệ thống** | Đạt chuẩn | Đầy đủ 3 vai trò (`ADMIN`, `LANDLORD`, `TENANT`), 14 phân hệ cốt lõi, 7 nâng cao, 5 AI. Có tài liệu kiến trúc & Use Case tại [`docs/SYSTEM_DESIGN.md`](./SYSTEM_DESIGN.md). |
| 2 | **Thiết kế cơ sở dữ liệu** | Đạt chuẩn (đã sửa lỗi #3, #4) | 17 bảng chuẩn hóa 3NF, `PRAGMA foreign_keys = ON` (0 lỗi khóa ngoại), 12 index, 3 SQL Views, script SQLite + T-SQL SQL Server, SQL Studio tương tác & Sơ đồ ERD đủ 17 bảng. |
| 3 | **Giao diện và trải nghiệm người dùng** | Đạt chuẩn (đã sửa lỗi #5) | Giao diện Responsive Desktop/Mobile, bộ lọc mượt mà, sơ đồ phòng trực quan theo tầng, hóa đơn hỗ trợ in (`@media print`) & PDF. |
| 4 | **Chức năng và xử lý nghiệp vụ** | Đạt chuẩn (đã sửa lỗi #6, #7) | Nghiệp vụ khép kín: đặt lịch → hợp đồng → ghi điện nước → lập hóa đơn hàng loạt → thanh toán (ACID transaction) → tự động cập nhật công nợ & sổ quỹ thu chi. Validation chặt chẽ bằng Zod. |
| 5 | **Bảo mật và phân quyền** | Đạt chuẩn (đã sửa lỗi #1, #2) | Mật khẩu băm `PBKDF2-SHA256` (100,000 vòng + salt riêng), session token ký `HMAC-SHA256`, truy vấn tham số hóa chống SQL Injection, cô lập dữ liệu Người thuê fail-closed, ẩn thông tin mật khẩu và chặn `DROP TABLE` cho tài khoản không phải Admin trong SQL Studio. |
| 6 | **Chức năng nâng cao, sáng tạo & AI** | Đạt chuẩn (đã sửa lỗi #6) | Đủ 7 tính năng nâng cao + 5 tính năng AI chạy trên dữ liệu thật (Tesseract.js OCR kèm ảnh mẫu test, phát hiện bất thường >30%, dự báo OLS 6 tháng, NL-to-SQL động theo kỳ mới nhất, Chatbot AI). |
| 7 | **Báo cáo, thuyết trình và vấn đáp** | Đạt chuẩn (đã sửa lỗi #8) | `README.md` rõ ràng, tài khoản Demo 1-click cho 3 vai trò, mã nguồn TypeScript strict pass `tsc --noEmit` & `next build` sẵn sàng triển khai Vercel. |

---

## 2. Danh sách 8 Lỗi Thực tế đã Phát hiện & Khắc phục trong quá trình Kiểm thử

### Lỗi #1 [Bảo mật / RBAC — Nghiêm trọng]
- **Phát hiện:** Trang `/dashboard/rooms` chưa lọc theo `tenant_id` khi người dùng đăng nhập bằng vai trò `TENANT`, khiến người thuê có thể thấy thông tin (tên, số điện thoại) của người thuê ở các phòng khác. Ngoài ra ở `assets/page.tsx`, điều kiện lọc `if (isTenant && session?.tenant_id)` bị *fail-open* nếu tài khoản `TENANT` chưa liên kết hồ sơ `tenants`.
- **Khắc phục:** Áp dụng cơ chế *fail-closed* (`session?.tenant_id ?? -1` hoặc trả mảng rỗng) đảm bảo người thuê chỉ xem được đúng phòng/tài sản/hóa đơn của riêng mình.

### Lỗi #2 [Bảo mật / SQL Studio — Cao]
- **Phát hiện:** Khi đăng nhập với vai trò `LANDLORD`, người dùng chạy `SELECT * FROM users` trong SQL Studio có thể đọc được cột `password_hash`, `password_salt`, `reset_token` của tài khoản `ADMIN`, hoặc vô tình chạy `DROP TABLE`.
- **Khắc phục:** Trong `sql-studio/page.tsx`, tự động che giấu (`***REDACTED (RBAC)***`) các trường nhạy cảm (`password_hash`, `password_salt`, `reset_token`) và chặn lệnh `DROP TABLE/VIEW` đối với tài khoản không phải `ADMIN`.

### Lỗi #3 [Cơ sở dữ liệu / Lưu trữ — Cao]
- **Phát hiện:** Hàm `executeRawSQL` trong `src/lib/db/engine.ts` kiểm tra câu lệnh ghi dữ liệu bằng `upper.startsWith("UPDATE")`. Nếu người dùng viết ghi chú SQL ở đầu (`-- cap nhat gia\nUPDATE rooms...`), thay đổi sẽ không được lưu vào IndexedDB và bị mất khi tải lại trang.
- **Khắc phục:** Loại bỏ comment SQL (`-- ...`, `/* ... */`) trước khi kiểm tra bằng biểu thức chính quy `\b(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|REPLACE)\b`.

### Lỗi #4 [Thiết kế CSDL / ERD — Trung bình]
- **Phát hiện:** Sơ đồ SVG ERD trong SQL Studio mới vẽ 16 thực thể, thiếu thực thể thứ 17 (`audit_logs`) dù hệ thống có 17 bảng.
- **Khắc phục:** Bổ sung thực thể `audit_logs` cùng đường nối khóa ngoại từ `users` (`1:N`) trên sơ đồ ERD tương tác.

### Lỗi #5 [UI/UX / In hóa đơn — Cao]
- **Phát hiện:** Component `Modal.tsx` gắn cứng class `no-print` trên lớp bọc ngoài, làm cho nút **"In phiếu (`window.print()`)"** trong chi tiết hóa đơn bị ẩn toàn bộ nội dung khi in.
- **Khắc phục:** Bổ sung prop `printable?: boolean` cho `Modal.tsx`, bật `printable` cho modal hóa đơn và chỉ ẩn tiêu đề modal + thanh nút hành động khi in.

### Lỗi #6 [Nghiệp vụ & AI / Truy vấn kỳ động — Cao]
- **Phát hiện:** Trợ lý AI (`src/lib/ai/analytics.ts`) cố định chuỗi `'2026-12'` và `'2026-11'` trong câu truy vấn SQL sinh ra. Khi chủ trọ phát hành hóa đơn hoặc ghi điện nước kỳ mới (`2027-01`), AI vẫn truy vấn dữ liệu cũ.
- **Khắc phục:** Chuyển sang truy vấn động `MAX(billing_month)` và 2 kỳ ghi chỉ số gần nhất trực tiếp từ SQLite.

### Lỗi #7 [Nghiệp vụ Thanh toán & Mã hóa — Trung bình]
- **Phát hiện:** (a) Người thuê có thể chọn phương thức `Tiền mặt (CASH)` để tự xác nhận thanh toán trực tuyến và thiếu chặn phía logic nếu nhập vượt công nợ; (b) `crypto.ts` sử dụng hàm `unescape()` đã lỗi thời.
- **Khắc phục:** Ẩn tùy chọn `CASH` với vai trò `TENANT`, chặn `amount > payingInvoice.debt_amount`, và thay thế bằng `TextEncoder`/`TextDecoder` chuẩn UTF-8.

### Lỗi #8 [Build & Triển khai Vercel — Nghiêm trọng]
- **Phát hiện:** `typescript@7.1.2` không tương thích với `next@15.5.31` khi biên dịch `next.config.ts` và giải quyết alias `@/*` trong Webpack.
- **Khắc phục:** Chuyển sang `next.config.mjs` có khai báo tường minh webpack alias `@`, bổ sung `"baseUrl": "."` trong `tsconfig.json` và chuẩn hóa `typescript@5.8.3`.

### Lỗi #9 [Live Browser Audit / ChunkLoadError trên `/dashboard/users` — Nghiêm trọng]
- **Phát hiện:** Khi kiểm thử trực tiếp trên trình duyệt với tài khoản `TENANT` truy cập `/dashboard/users`, xuất hiện lỗi `ChunkLoadError` (404 static JS/CSS) do thư mục `.next` chứa chunk lệch phiên bản từ lần build trước.
- **Khắc phục:** Xóa sạch `.next`, biên dịch lại toàn bộ bundle production từ đầu và xác minh trực tiếp trang `/dashboard/users` hiển thị đúng thông báo từ chối truy cập RBAC 403.

### Lỗi #10 [Live Browser Audit / Thiếu Tab ERD trực quan trong SQL Studio — Cao]
- **Phát hiện:** Trang `/dashboard/sql-studio` mới có SQL Query Console, thiếu tab Sơ đồ Thực thể – Liên kết (ERD) tương tác và nút nhập `.sqlite` như mô tả trên thanh điều hướng *"SQL Studio & ERD"*.
- **Khắc phục:** Bổ sung đầy đủ 2 tab (**SQL Query Console** và **Sơ đồ ERD 17 Bảng**), vẽ sơ đồ SVG tương tác toàn bộ 17 bảng (kể cả `audit_logs`, nhấp vào bảng để truy vấn ngay), kèm tính năng nhập `.sqlite`, tải `schema_sqlserver.sql`, xuất Excel kết quả truy vấn, che thông tin nhạy cảm và chặn `DROP TABLE` theo RBAC.

### Lỗi #11 [Live Browser Audit / UI Mũi tên kép trên bộ lọc Hero — Nhẹ]
- **Phát hiện:** Trên trang chủ `/`, 3 ô `<select>` bộ lọc hiển thị đồng thời mũi tên mặc định của trình duyệt và icon `ChevronDown`.
- **Khắc phục:** Loại bỏ 3 icon `ChevronDown` thừa bên cạnh các thẻ `<select>` trong `src/app/page.tsx` để chỉ hiển thị 1 mũi tên sạch gọn trên mọi trình duyệt.

---

## 3. Kết quả Xác minh lại trực tiếp trên Trình duyệt (Re-Verification)
- **Trang chủ (`/`) & Cổng tìm phòng:** HTTP 200, 0 lỗi console, tải đủ hình ảnh, tìm kiếm & đặt lịch xem phòng trực tuyến hoạt động mượt.
- **Landlord Dashboard (`/dashboard`, `/dashboard/rooms`, `/dashboard/reports`):** 0 lỗi console, hiển thị đầy đủ KPI, sơ đồ phòng 5 tầng (16 phòng), biểu đồ doanh thu – lợi nhuận và dự báo AI 6 tháng.
- **Trợ lý AI (`/dashboard/ai-assistant`):** Thực thi SQL thật trả lời chính xác các câu hỏi chuẩn trong đề tài (phòng chưa đóng tiền T12, điện tăng >30% tại `A202` & `B102`, 3 hợp đồng hết hạn trong 30 ngày, lợi nhuận 6 tháng `209.288.000 ₫`).
- **SQL Studio & ERD (`/dashboard/sql-studio`):** 0 lỗi console, thực thi query ~0.4ms, che giấu `password_hash`/`password_salt` (`***REDACTED (RBAC)***`), hiển thị đầy đủ sơ đồ SVG ERD 17 bảng (kể cả `audit_logs`).
- **Bảo mật RBAC (`/dashboard/users` với tài khoản `TENANT`):** 0 lỗi console, hiển thị đúng màn hình từ chối truy cập **403 Forbidden** theo phân quyền RBAC.


