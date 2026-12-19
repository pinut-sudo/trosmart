# Mô tả Dự án, Kiến trúc, Thư viện & Công nghệ — TroSmart

> **Tên dự án:** TroSmart — Ứng dụng Web Quản lý Nhà trọ Thông minh (Tích hợp SQL Tương tác & Trí tuệ nhân tạo)  
> **Đề tài:** Môn Lập trình Web — Xây dựng ứng dụng web quản lý nhà trọ  
> **Website Production (Vercel):** https://trosmart.vercel.app  
> **Mã nguồn GitHub:** https://github.com/pinut-sudo/trosmart

---

## 1. Mô tả tổng quan dự án

**TroSmart** là nền tảng web quản lý nhà trọ và căn hộ mini toàn diện được xây dựng nhằm số hóa toàn bộ vòng đời vận hành kinh doanh phòng trọ, kết nối liền mạch giữa **Khách tìm phòng**, **Người thuê trọ**, **Chủ nhà trọ** và **Quản trị viên hệ thống**.

### 1.1. Mục tiêu giải quyết
- **Chủ nhà trọ (Landlord):** Quản lý tập trung nhiều khu trọ/tòa nhà/tầng, theo dõi trạng thái phòng trên sơ đồ trực quan, tự động tính tiền điện nước (kèm quét ảnh công tơ bằng AI OCR), lập hóa đơn hàng loạt, theo dõi công nợ, sổ quỹ thu chi, phân tích lợi nhuận và tra cứu dữ liệu bằng ngôn ngữ tự nhiên tiếng Việt.
- **Người thuê trọ (Tenant):** Đăng nhập xem thông tin phòng đang thuê, hợp đồng, tài sản bàn giao, chỉ số điện nước hàng tháng, hóa đơn chi tiết (kèm thông tin VietQR/MoMo/VNPay), gửi yêu cầu sửa chữa sự cố và nhận thông báo thời gian thực.
- **Quản trị viên (Admin):** Quản lý toàn bộ hệ thống, phân quyền RBAC 3 vai trò, khóa/mở khóa tài khoản và theo dõi nhật ký kiểm toán bảo mật (`audit_logs`).
- **Khách tìm phòng (Public Portal):** Tìm kiếm, lọc phòng trống theo loại phòng/khu vực/mức giá ngay trên trang chủ, xem chi tiết từng phòng và đặt lịch xem phòng trực tuyến.

### 1.2. Phạm vi chức năng đã hoàn thiện
- **14 Phân hệ nghiệp vụ cốt lõi:**
  1. Tài khoản (Đăng ký, đăng nhập, khôi phục mật khẩu OTP 6 số, phân quyền 3 vai trò).
  2. Khu trọ & Tầng (Đa cơ sở, đơn giá điện/nước mặc định, nội quy riêng).
  3. Phòng trọ (CRUD, lọc trạng thái, tìm kiếm, bật/tắt đăng tin công khai).
  4. Người thuê (Hồ sơ cá nhân, CCCD unique, liên hệ khẩn cấp, lịch sử thuê).
  5. Hợp đồng (Lập hợp đồng, tự động chuyển trạng thái phòng, gia hạn, thanh lý & tính hoàn cọc).
  6. Dịch vụ (Điện, nước, WiFi, giữ xe, vệ sinh, thang máy theo đơn vị tính).
  7. Điện nước (Tự động kế thừa chỉ số cũ, ràng buộc `chỉ số mới >= cũ`, tính tiêu thụ & thành tiền).
  8. Hóa đơn (Lập hóa đơn hàng loạt tự động theo kỳ, xem chi tiết, in trực tiếp, xuất PDF & Excel).
  9. Thanh toán & Công nợ (Thanh toán toàn phần hoặc nhiều đợt `PARTIAL`/`PAID`, giao dịch ACID tự đồng bộ sổ quỹ).
  10. Thu chi (Sổ quỹ doanh thu, chi phí, lợi nhuận ròng theo tháng & khu trọ).
  11. Sự cố & Sửa chữa (Báo lỗi trực tuyến, phân công thợ, tự động hạch toán chi phí khi hoàn tất).
  12. Thông báo (Tiền phòng, lịch bảo trì, nội quy, cảnh báo AI, đồng bộ đa tab).
  13. Báo cáo thống kê (Biểu đồ doanh thu – chi phí – lợi nhuận, tỷ lệ lấp đầy, công nợ).
  14. Tài sản & Bàn giao (Thiết bị nội thất theo phòng, giá trị mua, tình trạng và trạng thái bàn giao).
- **7 Chức năng nâng cao:** Sơ đồ phòng theo từng tầng, cảnh báo hợp đồng sắp hết hạn ≤30 ngày, cổng đăng tin & tìm phòng trống công khai, đặt lịch xem phòng trực tuyến, thông báo thời gian thực (`BroadcastChannel`), xuất báo cáo Excel (`.xlsx`) & PDF (`.pdf`), giao diện Responsive trên điện thoại/tablet/desktop.
- **5 Tính năng Trí tuệ nhân tạo (AI):**
  1. **AI Chatbot:** Giải đáp 24/7 về phòng trống, bảng giá dịch vụ, nội quy và hóa đơn cá nhân dựa trên dữ liệu SQLite trực tiếp.
  2. **AI OCR (`Tesseract.js`):** Đọc chỉ số đồng hồ điện/nước từ ảnh chụp thật (có tích hợp trình tạo ảnh công tơ mẫu để kiểm thử ngay).
  3. **Phát hiện bất thường:** Tự động cảnh báo các phòng có mức tiêu thụ điện/nước tăng trên 30% so với tháng trước.
  4. **Dự báo AI (OLS Linear Regression):** Dự báo doanh thu, lợi nhuận và tỷ lệ phòng trống 6 tháng tiếp theo.
  5. **Trợ lý AI (Natural Language → SQL):** Chuyển đổi câu hỏi tiếng Việt tự nhiên thành truy vấn SQL thực tế chạy trực tiếp trên SQLite và hiển thị cả câu trả lời, bảng kết quả lẫn mã SQL minh bạch.

---

## 2. Kiến trúc & Cơ sở dữ liệu SQL

- **Mô hình lưu trữ:** Cơ sở dữ liệu quan hệ chuẩn hóa **3NF** gồm **17 bảng**, **12 Indexes** và **3 SQL Views** (`v_room_overview`, `v_monthly_finance`, `v_unpaid_invoices`), bật toàn vẹn khóa ngoại `PRAGMA foreign_keys = ON`.
- **Tệp cơ sở dữ liệu trong thư mục `database/`:**
  - `database/trosmart.db` — **Tệp SQLite 3 nhị phân thực tế** chứa đủ 17 bảng, 3 Views và dữ liệu mẫu 6 tháng (07/2026 – 12/2026), mở trực tiếp bằng **DB Browser for SQLite**, **DBeaver**, **DataGrip**, **VS Code (SQLite Viewer)** hoặc `sqlite3`.
  - `database/schema.sql` — Kịch bản tạo bảng chuẩn SQLite / ANSI SQL.
  - `database/seed.sql` — Kịch bản nạp dữ liệu mẫu đầy đủ 6 tháng.
  - `database/schema_sqlserver.sql` — Kịch bản T-SQL tương thích Microsoft SQL Server Management Studio (SSMS).
  - `database/ERD.md` — Sơ đồ Thực thể – Liên kết (Mermaid ERD) và từ điển dữ liệu 17 bảng.
- **SQL Studio tích hợp ngay trên web (`/dashboard/sql-studio`):** Cho phép viết & chạy SQL trực tiếp trên trình duyệt thông qua SQLite WebAssembly (`sql.js`) lưu bền vững trong IndexedDB, xem sơ đồ SVG ERD 17 bảng, tải xuống/nhập lại tệp `.sqlite`, xuất dump `.sql` và đặt lại dữ liệu mẫu.

---

## 3. Danh sách Công nghệ & Thư viện Mã nguồn mở được sử dụng

### 3.1. Nền tảng & Ngôn ngữ cốt lõi
| Công nghệ / Thư viện | Phiên bản | Nguồn GitHub / Chuẩn | Vai trò trong dự án |
|---|---|---|---|
| **Next.js (App Router)** | `15.5.31` | [`vercel/next.js`](https://github.com/vercel/next.js) | Framework React hiện đại quản lý định tuyến 26 trang, tối ưu SSR/Static build và triển khai mượt trên Vercel |
| **React & React DOM** | `19.3.1` | [`facebook/react`](https://github.com/facebook/react) | Xây dựng giao diện hướng thành phần (Component-based UI) và quản lý trạng thái ứng dụng (`AppContext`) |
| **TypeScript** | `5.8.3` | [`microsoft/TypeScript`](https://github.com/microsoft/TypeScript) | Kiểm tra kiểu tĩnh nghiêm ngặt (`strict: true`) cho toàn bộ 17 thực thể dữ liệu, biểu mẫu và nghiệp vụ |
| **Tailwind CSS** | `3.4.19` | [`tailwindlabs/tailwindcss`](https://github.com/tailwindlabs/tailwindcss) | Hệ thống styling utility-first xây dựng giao diện tối giản, sắc nét, responsive cho mọi kích thước màn hình |
| **PostCSS & Autoprefixer** | `8.5.35` / `10.4.x` | [`postcss/postcss`](https://github.com/postcss/postcss) | Biên dịch CSS và tự động thêm tiền tố tương thích đa trình duyệt |

### 3.2. Cơ sở dữ liệu & Kiểm tra dữ liệu
| Thư viện | Phiên bản | Nguồn GitHub | Vai trò trong dự án |
|---|---|---|---|
| **sql.js** | `1.17.0` | [`sql-js/sql.js`](https://github.com/sql-js/sql.js) | Động cơ SQLite 3 biên dịch sang WebAssembly (`public/sql-wasm.wasm`), thực thi SQL thực tế, kiểm tra khóa ngoại, giao dịch ACID và lưu bền vững qua `IndexedDB` |
| **Zod** | `4.6.7` | [`colinhacks/zod`](https://github.com/colinhacks/zod) | Kiểm tra tính hợp lệ dữ liệu đầu vào (regex SĐT Việt Nam, CCCD 9–12 số, mật khẩu mạnh, `elec_new >= elec_old`, `end_date > start_date`, chống nhập âm) |

### 3.3. Trí tuệ nhân tạo (AI) & Trực quan hóa dữ liệu
| Thư viện | Phiên bản | Nguồn GitHub | Vai trò trong dự án |
|---|---|---|---|
| **Tesseract.js** | `7.0.0` | [`naptha/tesseract.js`](https://github.com/naptha/tesseract.js) | Thư viện OCR mã nguồn mở chạy trên trình duyệt để nhận diện chữ số công tơ điện, nước từ hình ảnh kèm độ tin cậy (%) |
| **Recharts** | `3.11.3` | [`recharts/recharts`](https://github.com/recharts/recharts) | Vẽ biểu đồ cột Doanh thu – Chi phí – Lợi nhuận, biểu đồ tròn tỷ lệ phòng, biểu đồ kết hợp dự báo AI 6 tháng và vùng tỷ lệ phòng trống |
| **Thuật toán nội bộ (`analytics.ts`)** | Custom TS | `src/lib/ai/analytics.ts` | Phát hiện bất thường tiêu thụ >30%, hồi quy tuyến tính OLS dự báo tài chính, bộ dịch Ngôn ngữ tự nhiên tiếng Việt → SQL (NL-to-SQL) và Chatbot theo dữ liệu SQLite |

### 3.4. Xuất báo cáo, Giao diện & Tiện ích
| Thư viện | Phiên bản | Nguồn GitHub | Vai trò trong dự án |
|---|---|---|---|
| **SheetJS (`xlsx`)** | `0.18.5` | [`SheetJS/sheetjs`](https://github.com/SheetJS/sheetjs) | Xuất hóa đơn, sổ quỹ thu chi, báo cáo thống kê nhiều sheet và kết quả SQL Studio ra tệp Excel (`.xlsx`) |
| **jsPDF & jsPDF-AutoTable** | `4.2.1` / `5.0.9` | [`parallax/jsPDF`](https://github.com/parallax/jsPDF) | Tạo và tải xuống hóa đơn tiền phòng và báo cáo thống kê định dạng PDF (`.pdf`) có bảng tự động |
| **Lucide React** | `1.94.0` | [`lucide-icons/lucide`](https://github.com/lucide-icons/lucide) | Bộ biểu tượng SVG nhẹ, sắc nét, đồng nhất trên toàn bộ giao diện |
| **clsx & tailwind-merge** | `2.1.1` / `3.7.3` | [`lukeed/clsx`](https://github.com/lukeed/clsx) | Gộp class Tailwind sạch gọn, tránh xung đột CSS |

### 3.5. Bảo mật & Công nghệ trình duyệt chuẩn Web API
- **Web Crypto API (`crypto.subtle`):** Băm mật khẩu bằng **PBKDF2-SHA256** (100,000 vòng lặp + muối ngẫu nhiên riêng từng tài khoản) và ký phiên đăng nhập dạng JWT bằng **HMAC-SHA256**.
- **Parameterized SQL Queries:** Mọi truy vấn nghiệp vụ đều truyền tham số `?` qua prepared statement nhằm phòng chống SQL Injection.
- **RBAC (Role-Based Access Control):** Phân quyền 3 vai trò (`ADMIN`, `LANDLORD`, `TENANT`), kiểm soát truy cập tuyến đường (`403 Forbidden`), cô lập dữ liệu cá nhân Người thuê theo cơ chế *fail-closed*, ẩn cột mật khẩu và chặn lệnh `DROP TABLE` đối với tài khoản không phải Admin trong SQL Studio.
- **IndexedDB & BroadcastChannel API:** Lưu trữ bền vững toàn bộ tệp SQLite trên trình duyệt và đồng bộ thông báo/dữ liệu theo thời gian thực giữa nhiều tab trình duyệt.
- **GitHub + Vercel CI/CD:** Quản lý mã nguồn trên GitHub (`pinut-sudo/trosmart`) và tự động build/triển khai Production trên hạ tầng Vercel Edge Network.

---

## 4. Hướng dẫn mở file `database/trosmart.db` bằng công cụ SQL

Bạn có thể mở trực tiếp tệp **`database/trosmart.db`** để kiểm tra toàn bộ 17 bảng, 3 Views và dữ liệu mẫu bằng một trong các công cụ sau:

1. **DB Browser for SQLite (nhanh & nhẹ nhất):**
   - Mở DB Browser for SQLite → chọn **Open Database** → trỏ tới `database/trosmart.db`.
   - Xem cấu trúc tại tab **Database Structure**, xem dữ liệu tại **Browse Data**, chạy truy vấn tại **Execute SQL**.
2. **DBeaver / DataGrip:**
   - Chọn **New Database Connection** → **SQLite** → trỏ đường dẫn **Path** tới `database/trosmart.db` → bấm **Finish**.
3. **VS Code / Antigravity IDE:**
   - Cài extension **SQLite Viewer** hoặc **SQLite3 Editor** → nhấp trực tiếp vào tệp `database/trosmart.db` để duyệt bảng và chạy SQL ngay trong trình soạn thảo.
4. **Một số câu truy vấn SQL mẫu để chạy thử ngay:**
   ```sql
   -- 1. Xem các phòng chưa đóng tiền tháng 12/2026
   SELECT * FROM v_unpaid_invoices WHERE billing_month = '2026-12';

   -- 2. Tổng doanh thu, chi phí và lợi nhuận 6 tháng gần nhất
   SELECT * FROM v_monthly_finance;

   -- 3. Tìm phòng tiêu thụ điện tăng trên 30% so với tháng trước
   SELECT r.room_code, m11.elec_usage AS thang_11, m12.elec_usage AS thang_12,
          ROUND((m12.elec_usage - m11.elec_usage) * 100.0 / m11.elec_usage, 1) AS tang_pct
   FROM meter_readings m12
   JOIN meter_readings m11 ON m12.room_id = m11.room_id
    AND m12.billing_month = '2026-12' AND m11.billing_month = '2026-11'
   JOIN rooms r ON m12.room_id = r.id
   WHERE (m12.elec_usage - m11.elec_usage) * 100.0 / m11.elec_usage >= 30;
   ```
