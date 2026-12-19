# Phân tích & Thiết kế Hệ thống — TroSmart

## 1. Kiến trúc tổng thể (System Architecture)

```mermaid
flowchart TB
    subgraph Client["Trình duyệt Web (Responsive Desktop / Mobile)"]
        UI["Next.js App Router UI (18 trang)"]
        RBAC["Auth & RBAC Guard (PBKDF2-SHA256 + HMAC JWT)"]
        ZOD["Zod Input Validation Layer"]
        AI["AI Engine (Tesseract.js OCR, Anomaly, OLS Forecast, NL-to-SQL, Chatbot)"]
        EXP["Export Engine (SheetJS .xlsx, jsPDF .pdf, @media print)"]
        SQL["sql.js (SQLite 3 WebAssembly - 17 bảng 3NF)"]
        IDB["IndexedDB Persistence + BroadcastChannel Real-time Sync"]
    end

    UI --> RBAC --> ZOD --> SQL
    UI --> AI --> SQL
    UI --> EXP
    SQL <--> IDB
```

## 2. Sơ đồ Use Case theo 3 Vai trò (RBAC)

```mermaid
flowchart LR
    GUEST["Khách vãng lai"]
    TENANT["Người thuê trọ"]
    LANDLORD["Chủ nhà trọ"]
    ADMIN["Quản trị viên"]

    GUEST --> UC1["Tìm kiếm phòng trống & Lọc giá"]
    GUEST --> UC2["Đặt lịch xem phòng trực tuyến"]
    GUEST --> UC3["Hỏi AI Chatbot về phòng & nội quy"]

    TENANT --> UC4["Xem phòng, hợp đồng & tài sản bàn giao"]
    TENANT --> UC5["Theo dõi chỉ số điện nước & hóa đơn"]
    TENANT --> UC6["Thanh toán trực tuyến (MoMo/VNPay/CK)"]
    TENANT --> UC7["Báo sự cố sửa chữa & Nhận thông báo"]

    LANDLORD --> UC8["Quản lý Khu trọ, Tầng, Sơ đồ phòng"]
    LANDLORD --> UC9["Quản lý Người thuê, Hợp đồng, Dịch vụ"]
    LANDLORD --> UC10["Ghi điện nước (AI OCR) & Lập hóa đơn hàng loạt"]
    LANDLORD --> UC11["Thu tiền, Công nợ, Thu chi & Báo cáo Dự báo AI"]
    LANDLORD --> UC12["Trợ lý AI (NL-to-SQL) & SQL Studio tương tác"]

    ADMIN --> UC12
    ADMIN --> UC13["Quản lý Tài khoản, Phân quyền & Audit Logs"]
```

## 3. Luồng nghiệp vụ khép kín (Core Business Flows)
1. **Quy trình Cho thuê (Lead → Contract)**: Khách đặt lịch trên `/` → Thông báo real-time tới Chủ trọ → Duyệt lịch tại `/dashboard/bookings` → Lập hợp đồng tại `/dashboard/contracts` → Tự động cập nhật phòng sang `OCCUPIED`, gắn dịch vụ mặc định và ghi phiếu Thu tiền cọc.
2. **Quy trình Tính tiền hàng tháng (Meter → Invoice → Payment → Cashflow)**:
   - Ghi chỉ số điện nước tại `/dashboard/utilities` (hỗ trợ quét ảnh bằng `Tesseract.js OCR`) → AI kiểm tra bất thường >30%.
   - Tự động lập hóa đơn hàng loạt tại `/dashboard/invoices` → Phát thông báo tới Người thuê → Xuất PDF / In / Excel.
   - Ghi nhận thanh toán tại `/dashboard/payments` (toàn phần hoặc một phần) → Tự động cập nhật `paid_amount`, `debt_amount`, `status` và hạch toán phiếu Thu vào `transactions`.
3. **Quy trình Thanh lý Hợp đồng**: Xác nhận hoàn cọc → Chuyển HĐ sang `TERMINATED` → Tự động trả phòng về `AVAILABLE` + đăng tin công khai lại + ghi phiếu Chi hoàn cọc.
