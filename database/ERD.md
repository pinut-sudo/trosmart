# Thiết kế Cơ sở dữ liệu & Sơ đồ Thực thể – Liên kết (ERD)

## 1. Tổng quan chuẩn hóa (3NF)
Cơ sở dữ liệu **TroSmart** được thiết kế chuẩn hóa đến dạng chuẩn 3 (3NF) gồm **17 bảng quan hệ** và **3 SQL Views**, đảm bảo:
- **1NF**: Mọi thuộc tính đều nguyên tử, có khóa chính (`PRIMARY KEY AUTOINCREMENT`).
- **2NF**: Không có phụ thuộc hàm bộ phận; bảng trung gian `contract_services` tách quan hệ N–N giữa `contracts` và `services`.
- **3NF**: Không có phụ thuộc bắc cầu; thông tin `properties` -> `floors` -> `rooms` phân cấp rõ ràng; `payments` tách khỏi `invoices` để hỗ trợ thanh toán nhiều đợt và theo dõi công nợ chính xác.
- **Toàn vẹn tham chiếu**: Bật `PRAGMA foreign_keys = ON`, có ràng buộc `UNIQUE`, `CHECK` (`elec_new >= elec_old`, `end_date > start_date`, `amount > 0`) và 12 `INDEX` tối ưu truy vấn.

## 2. Sơ đồ ERD (Mermaid)

```mermaid
erDiagram
    USERS ||--o{ PROPERTIES : "owns (owner_id)"
    USERS ||--o| TENANTS : "maps to (user_id)"
    USERS ||--o{ NOTIFICATIONS : "sends/receives"
    USERS ||--o{ AUDIT_LOGS : "records"

    PROPERTIES ||--|{ FLOORS : "has"
    PROPERTIES ||--|{ ROOMS : "contains"
    PROPERTIES ||--|{ SERVICES : "offers"
    PROPERTIES ||--o{ TRANSACTIONS : "tracks cashflow"

    FLOORS ||--|{ ROOMS : "locates"

    ROOMS ||--o{ CONTRACTS : "leased under"
    ROOMS ||--o{ METER_READINGS : "records utility"
    ROOMS ||--o{ MAINTENANCE_REQUESTS : "reports issue"
    ROOMS ||--o{ ASSETS : "equips"
    ROOMS ||--o{ VIEWING_BOOKINGS : "booked for view"

    TENANTS ||--o{ CONTRACTS : "signs"
    TENANTS ||--o{ INVOICES : "billed"
    TENANTS ||--o{ MAINTENANCE_REQUESTS : "submits"

    CONTRACTS ||--o{ CONTRACT_SERVICES : "subscribes"
    SERVICES ||--o{ CONTRACT_SERVICES : "included in"
    CONTRACTS ||--o{ INVOICES : "generates"

    INVOICES ||--o{ PAYMENTS : "settled by"
    INVOICES ||--o{ TRANSACTIONS : "posts income"
```

## 3. Từ điển dữ liệu (17 bảng)

| STT | Tên bảng | Mô tả nghiệp vụ | Khóa chính / Khóa ngoại chính |
|---|---|---|---|
| 1 | `users` | Tài khoản & phân quyền (`ADMIN`, `LANDLORD`, `TENANT`) | PK `id`, UNIQUE `email` |
| 2 | `properties` | Khu trọ / Tòa nhà, giá điện nước mặc định, nội quy | PK `id`, FK `owner_id -> users.id` |
| 3 | `floors` | Tầng trong mỗi khu trọ | PK `id`, FK `property_id -> properties.id` |
| 4 | `rooms` | Phòng trọ, diện tích, giá thuê, trạng thái, đăng tin công khai | PK `id`, FK `property_id`, `floor_id` |
| 5 | `tenants` | Hồ sơ người thuê (CCCD, liên hệ, lịch sử thuê) | PK `id`, UNIQUE `cccd`, FK `user_id` |
| 6 | `contracts` | Hợp đồng thuê, gia hạn, thanh lý & tiền cọc | PK `id`, FK `room_id`, `tenant_id` |
| 7 | `services` | Danh mục dịch vụ (Điện, Nước, Internet, Giữ xe, Vệ sinh) | PK `id`, FK `property_id` |
| 8 | `contract_services` | Dịch vụ áp dụng riêng cho từng hợp đồng | PK `id`, FK `contract_id`, `service_id` |
| 9 | `meter_readings` | Chỉ số điện nước hàng tháng & độ tin cậy OCR | PK `id`, FK `room_id`, `recorded_by` |
| 10 | `invoices` | Hóa đơn tiền phòng + điện + nước + dịch vụ + công nợ | PK `id`, FK `contract_id`, `room_id`, `tenant_id` |
| 11 | `payments` | Lịch sử thanh toán nhiều đợt (Tiền mặt, Chuyển khoản, MoMo, VNPay) | PK `id`, FK `invoice_id`, `received_by` |
| 12 | `transactions` | Sổ quỹ Thu – Chi tính doanh thu, chi phí, lợi nhuận | PK `id`, FK `property_id`, `reference_invoice_id` |
| 13 | `maintenance_requests` | Phiếu báo sự cố & sửa chữa | PK `id`, FK `room_id`, `tenant_id` |
| 14 | `notifications` | Thông báo thời gian thực theo vai trò/người dùng | PK `id`, FK `sender_id`, `target_user_id` |
| 15 | `assets` | Tài sản, nội thất phòng & tình trạng bàn giao | PK `id`, FK `room_id` |
| 16 | `viewing_bookings` | Lịch hẹn xem phòng trực tuyến từ khách | PK `id`, FK `room_id` |
| 17 | `audit_logs` | Nhật ký bảo mật & truy vết hành động quan trọng | PK `id`, FK `user_id` |
