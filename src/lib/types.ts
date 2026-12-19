export type UserRole = "ADMIN" | "LANDLORD" | "TENANT";

export interface User {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: "ACTIVE" | "LOCKED";
  created_at: string;
}

export interface AuthSession {
  user: User;
  tenant_id: number | null;
  token: string;
  expires_at: number;
}

export interface Property {
  id: number;
  owner_id: number;
  name: string;
  address: string;
  ward: string;
  district: string;
  city: string;
  total_floors: number;
  electricity_price: number;
  water_price: number;
  rules: string;
  description: string;
  created_at: string;
}

export interface Floor {
  id: number;
  property_id: number;
  floor_number: number;
  name: string;
  description: string;
}

export type RoomStatus = "AVAILABLE" | "OCCUPIED" | "MAINTENANCE" | "RESERVED";

export interface Room {
  id: number;
  property_id: number;
  floor_id: number;
  room_code: string;
  name: string;
  area_m2: number;
  base_price: number;
  max_occupants: number;
  status: RoomStatus;
  amenities: string;
  description: string;
  is_public_listed: number;
  image_url: string;
  created_at: string;
  // Joined fields
  property_name?: string;
  property_address?: string;
  property_district?: string;
  floor_name?: string;
  floor_number?: number;
  tenant_name?: string | null;
  tenant_phone?: string | null;
  contract_end_date?: string | null;
  electricity_price?: number;
  water_price?: number;
}

export interface Tenant {
  id: number;
  user_id: number | null;
  full_name: string;
  cccd: string;
  dob: string;
  gender: "Nam" | "Nữ" | "Khác";
  phone: string;
  email: string;
  hometown: string;
  occupation: string;
  emergency_contact: string;
  rental_history: string;
  status: "ACTIVE" | "MOVED_OUT" | "POTENTIAL";
  created_at: string;
  current_room?: string | null;
}

export interface Contract {
  id: number;
  contract_code: string;
  room_id: number;
  tenant_id: number;
  start_date: string;
  end_date: string;
  monthly_rent: number;
  deposit_amount: number;
  payment_day: number;
  status: "ACTIVE" | "EXPIRED" | "TERMINATED";
  terms: string;
  terminated_at: string | null;
  refund_amount: number;
  created_at: string;
  room_code?: string;
  property_name?: string;
  tenant_name?: string;
  tenant_phone?: string;
}

export interface ServiceItem {
  id: number;
  property_id: number;
  code: string;
  name: string;
  unit: string;
  unit_price: number;
  pricing_type: "PER_UNIT" | "PER_ROOM" | "PER_PERSON";
  is_active: number;
  description: string;
  property_name?: string;
}

export interface MeterReading {
  id: number;
  room_id: number;
  billing_month: string;
  elec_old: number;
  elec_new: number;
  elec_usage: number;
  elec_price: number;
  water_old: number;
  water_new: number;
  water_usage: number;
  water_price: number;
  ocr_image_name: string;
  ocr_confidence: number;
  recorded_by: number | null;
  recorded_at: string;
  note: string;
  room_code?: string;
  property_name?: string;
}

export interface Invoice {
  id: number;
  invoice_code: string;
  contract_id: number;
  room_id: number;
  tenant_id: number;
  billing_month: string;
  room_fee: number;
  elec_fee: number;
  water_fee: number;
  service_fee: number;
  other_fee: number;
  discount: number;
  total_amount: number;
  paid_amount: number;
  debt_amount: number;
  due_date: string;
  status: "UNPAID" | "PARTIAL" | "PAID" | "OVERDUE";
  note: string;
  created_at: string;
  room_code?: string;
  property_name?: string;
  tenant_name?: string;
  tenant_phone?: string;
}

export interface Payment {
  id: number;
  payment_code: string;
  invoice_id: number;
  amount: number;
  payment_method: "CASH" | "BANK_TRANSFER" | "MOMO" | "VNPAY";
  payment_date: string;
  reference_no: string;
  received_by: number | null;
  note: string;
  created_at: string;
  invoice_code?: string;
  room_code?: string;
  tenant_name?: string;
  billing_month?: string;
}

export interface Transaction {
  id: number;
  property_id: number;
  type: "INCOME" | "EXPENSE";
  category: string;
  amount: number;
  transaction_date: string;
  reference_invoice_id: number | null;
  description: string;
  created_by: number | null;
  created_at: string;
  property_name?: string;
}

export interface MaintenanceRequest {
  id: number;
  ticket_code: string;
  room_id: number;
  tenant_id: number | null;
  title: string;
  category: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  estimated_cost: number;
  actual_cost: number;
  assigned_to: string;
  created_at: string;
  resolved_at: string | null;
  room_code?: string;
  property_name?: string;
  tenant_name?: string;
}

export interface NotificationItem {
  id: number;
  sender_id: number | null;
  target_role: "ALL" | "ADMIN" | "LANDLORD" | "TENANT";
  target_user_id: number | null;
  property_id: number | null;
  type: "BILLING" | "MAINTENANCE" | "RULES" | "CONTRACT" | "ANOMALY" | "BOOKING" | "GENERAL";
  title: string;
  content: string;
  is_read: number;
  created_at: string;
  sender_name?: string;
}

export interface AssetItem {
  id: number;
  room_id: number;
  asset_code: string;
  name: string;
  category: string;
  brand: string;
  purchase_date: string;
  purchase_price: number;
  condition: "NEW" | "GOOD" | "FAIR" | "DAMAGED" | "BROKEN";
  handover_status: "HANDED_OVER" | "RETURNED" | "IN_STOCK" | "REPAIRING";
  handover_date: string;
  note: string;
  room_code?: string;
  property_name?: string;
}

export interface ViewingBooking {
  id: number;
  room_id: number;
  visitor_name: string;
  visitor_phone: string;
  visitor_email: string;
  preferred_date: string;
  preferred_time: string;
  message: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  created_at: string;
  room_code?: string;
  room_name?: string;
  property_name?: string;
}

export interface AuditLog {
  id: number;
  user_id: number | null;
  user_email: string;
  role: string;
  action: string;
  entity: string;
  entity_id: string;
  details: string;
  created_at: string;
}

export interface SqlExecutionResult {
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
  executionMs: number;
  isMutation: boolean;
  changes: number;
  error?: string;
}

export interface AnomalyAlert {
  room_id: number;
  room_code: string;
  property_name: string;
  billing_month: string;
  metric: "ELECTRIC" | "WATER";
  prev_usage: number;
  curr_usage: number;
  increase_pct: number;
  severity: "WARNING" | "CRITICAL";
  message: string;
}

export interface ForecastPoint {
  month: string;
  actualRevenue?: number;
  actualExpense?: number;
  actualProfit?: number;
  forecastRevenue?: number;
  forecastProfit?: number;
  vacancyRate: number;
  isForecast: boolean;
}
