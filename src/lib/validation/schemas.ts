import { z } from "zod";

const phoneRegex = /^(0|\+84)[0-9]{9,10}$/;
const cccdRegex = /^[0-9]{9,12}$/;

export const loginSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
});

export const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, "Họ tên phải có ít nhất 2 ký tự").max(100),
    email: z.string().trim().email("Email không đúng định dạng"),
    phone: z.string().trim().regex(phoneRegex, "Số điện thoại Việt Nam không hợp lệ (10 số)"),
    role: z.enum(["LANDLORD", "TENANT"]),
    password: z
      .string()
      .min(8, "Mật khẩu phải tối thiểu 8 ký tự")
      .regex(/[A-Z]/, "Mật khẩu cần ít nhất 1 chữ hoa")
      .regex(/[0-9]/, "Mật khẩu cần ít nhất 1 chữ số"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

export const propertySchema = z.object({
  name: z.string().trim().min(3, "Tên khu trọ tối thiểu 3 ký tự"),
  address: z.string().trim().min(5, "Địa chỉ tối thiểu 5 ký tự"),
  ward: z.string().trim().optional().default(""),
  district: z.string().trim().min(2, "Vui lòng nhập quận/huyện"),
  city: z.string().trim().min(2, "Vui lòng nhập tỉnh/thành phố"),
  total_floors: z.coerce.number().int().min(1, "Tối thiểu 1 tầng").max(50),
  electricity_price: z.coerce.number().min(0, "Giá điện không được âm"),
  water_price: z.coerce.number().min(0, "Giá nước không được âm"),
  rules: z.string().optional().default(""),
  description: z.string().optional().default(""),
});

export const roomSchema = z.object({
  property_id: z.coerce.number().int().positive("Vui lòng chọn khu trọ"),
  floor_id: z.coerce.number().int().positive("Vui lòng chọn tầng"),
  room_code: z.string().trim().min(2, "Mã phòng tối thiểu 2 ký tự").max(20),
  name: z.string().trim().min(3, "Tên phòng tối thiểu 3 ký tự"),
  area_m2: z.coerce.number().positive("Diện tích phải lớn hơn 0").max(500),
  base_price: z.coerce.number().min(500000, "Giá phòng tối thiểu 500,000đ"),
  max_occupants: z.coerce.number().int().min(1).max(10),
  status: z.enum(["AVAILABLE", "OCCUPIED", "MAINTENANCE", "RESERVED"]),
  amenities: z.string().optional().default(""),
  description: z.string().optional().default(""),
  is_public_listed: z.coerce.number().int().min(0).max(1).default(1),
});

export const tenantSchema = z.object({
  full_name: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự"),
  cccd: z.string().trim().regex(cccdRegex, "Số CCCD/CMND phải từ 9 đến 12 chữ số"),
  dob: z.string().optional().default(""),
  gender: z.enum(["Nam", "Nữ", "Khác"]),
  phone: z.string().trim().regex(phoneRegex, "Số điện thoại không hợp lệ"),
  email: z.string().trim().email("Email không hợp lệ").or(z.literal("")),
  hometown: z.string().optional().default(""),
  occupation: z.string().optional().default(""),
  emergency_contact: z.string().optional().default(""),
  rental_history: z.string().optional().default(""),
  status: z.enum(["ACTIVE", "MOVED_OUT", "POTENTIAL"]).default("ACTIVE"),
});

export const contractSchema = z
  .object({
    room_id: z.coerce.number().int().positive("Vui lòng chọn phòng"),
    tenant_id: z.coerce.number().int().positive("Vui lòng chọn người thuê"),
    start_date: z.string().min(10, "Chọn ngày bắt đầu"),
    end_date: z.string().min(10, "Chọn ngày kết thúc"),
    monthly_rent: z.coerce.number().positive("Tiền thuê phải lớn hơn 0"),
    deposit_amount: z.coerce.number().min(0, "Tiền cọc không được âm"),
    payment_day: z.coerce.number().int().min(1).max(28),
    terms: z.string().optional().default(""),
  })
  .refine((d) => d.end_date > d.start_date, {
    message: "Ngày kết thúc phải sau ngày bắt đầu",
    path: ["end_date"],
  });

export const serviceSchema = z.object({
  property_id: z.coerce.number().int().positive(),
  code: z.string().trim().min(2, "Mã dịch vụ tối thiểu 2 ký tự").max(20),
  name: z.string().trim().min(2, "Tên dịch vụ tối thiểu 2 ký tự"),
  unit: z.string().trim().min(1, "Nhập đơn vị tính"),
  unit_price: z.coerce.number().min(0, "Đơn giá không được âm"),
  pricing_type: z.enum(["PER_UNIT", "PER_ROOM", "PER_PERSON"]),
  description: z.string().optional().default(""),
});

export const meterReadingSchema = z
  .object({
    room_id: z.coerce.number().int().positive("Chọn phòng"),
    billing_month: z.string().regex(/^\d{4}-\d{2}$/, "Tháng không hợp lệ (YYYY-MM)"),
    elec_old: z.coerce.number().min(0, "Chỉ số điện cũ >= 0"),
    elec_new: z.coerce.number().min(0, "Chỉ số điện mới >= 0"),
    elec_price: z.coerce.number().min(0),
    water_old: z.coerce.number().min(0, "Chỉ số nước cũ >= 0"),
    water_new: z.coerce.number().min(0, "Chỉ số nước mới >= 0"),
    water_price: z.coerce.number().min(0),
    note: z.string().optional().default(""),
  })
  .refine((d) => d.elec_new >= d.elec_old, {
    message: "Chỉ số điện mới phải lớn hơn hoặc bằng chỉ số cũ",
    path: ["elec_new"],
  })
  .refine((d) => d.water_new >= d.water_old, {
    message: "Chỉ số nước mới phải lớn hơn hoặc bằng chỉ số cũ",
    path: ["water_new"],
  });

export const paymentSchema = z.object({
  invoice_id: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive("Số tiền thanh toán phải lớn hơn 0"),
  payment_method: z.enum(["CASH", "BANK_TRANSFER", "MOMO", "VNPAY"]),
  payment_date: z.string().min(10, "Chọn ngày thanh toán"),
  reference_no: z.string().optional().default(""),
  note: z.string().optional().default(""),
});

export const transactionSchema = z.object({
  property_id: z.coerce.number().int().positive(),
  type: z.enum(["INCOME", "EXPENSE"]),
  category: z.string().trim().min(2, "Nhập hạng mục"),
  amount: z.coerce.number().positive("Số tiền phải lớn hơn 0"),
  transaction_date: z.string().min(10),
  description: z.string().trim().min(2, "Nhập mô tả"),
});

export const maintenanceSchema = z.object({
  room_id: z.coerce.number().int().positive("Chọn phòng"),
  title: z.string().trim().min(4, "Tiêu đề sự cố tối thiểu 4 ký tự"),
  category: z.string().trim().min(2),
  description: z.string().trim().min(6, "Mô tả chi tiết tối thiểu 6 ký tự"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
});

export const assetSchema = z.object({
  room_id: z.coerce.number().int().positive("Chọn phòng"),
  asset_code: z.string().trim().min(3, "Mã tài sản tối thiểu 3 ký tự"),
  name: z.string().trim().min(2, "Tên thiết bị tối thiểu 2 ký tự"),
  category: z.string().trim().min(2),
  brand: z.string().optional().default(""),
  purchase_date: z.string().optional().default(""),
  purchase_price: z.coerce.number().min(0, "Giá mua không được âm"),
  condition: z.enum(["NEW", "GOOD", "FAIR", "DAMAGED", "BROKEN"]),
  handover_status: z.enum(["HANDED_OVER", "RETURNED", "IN_STOCK", "REPAIRING"]),
  note: z.string().optional().default(""),
});

export const bookingSchema = z.object({
  room_id: z.coerce.number().int().positive("Chọn phòng"),
  visitor_name: z.string().trim().min(2, "Vui lòng nhập họ tên"),
  visitor_phone: z.string().trim().regex(phoneRegex, "Số điện thoại không hợp lệ"),
  visitor_email: z.string().trim().email("Email không hợp lệ").or(z.literal("")),
  preferred_date: z.string().min(10, "Chọn ngày xem phòng"),
  preferred_time: z.string().min(4, "Chọn khung giờ"),
  message: z.string().optional().default(""),
});
