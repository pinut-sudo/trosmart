import { dbEngine } from "../db/engine";
import {
  generateRandomSalt,
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "./crypto";
import type { AuthSession, User, UserRole } from "../types";

const SESSION_STORAGE_KEY = "trosmart_auth_session_v1";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

interface DbUserRow extends User {
  password_hash: string;
  password_salt: string;
  reset_token: string | null;
  reset_expires_at: string | null;
}

export async function loginUser(
  email: string,
  password: string
): Promise<{ session?: AuthSession; error?: string }> {
  await dbEngine.init();
  const normalizedEmail = email.trim().toLowerCase();
  const row = dbEngine.queryOne<DbUserRow>(
    "SELECT * FROM users WHERE lower(email) = ?",
    [normalizedEmail]
  );

  if (!row) {
    return { error: "Email hoặc mật khẩu không chính xác." };
  }
  if (row.status === "LOCKED") {
    return { error: "Tài khoản này đã bị khóa. Vui lòng liên hệ Quản trị viên." };
  }

  const valid = await verifyPassword(password, row.password_salt, row.password_hash);
  if (!valid) {
    await dbEngine.logAudit(
      { id: row.id, email: row.email, role: row.role },
      "LOGIN_FAILED",
      "users",
      row.id,
      "Đăng nhập thất bại: sai mật khẩu"
    );
    return { error: "Email hoặc mật khẩu không chính xác." };
  }

  const tenantRow = dbEngine.queryOne<{ id: number }>(
    "SELECT id FROM tenants WHERE user_id = ? LIMIT 1",
    [row.id]
  );

  const user: User = {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    status: row.status,
    created_at: row.created_at,
  };

  const expires_at = Date.now() + SESSION_TTL_MS;
  const token = await signSessionToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    tenant_id: tenantRow?.id ?? null,
    exp: expires_at,
  });

  const session: AuthSession = {
    user,
    tenant_id: tenantRow?.id ?? null,
    token,
    expires_at,
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  }

  await dbEngine.logAudit(
    user,
    "LOGIN_SUCCESS",
    "users",
    user.id,
    `Đăng nhập thành công với vai trò ${user.role}`
  );

  return { session };
}

export async function registerUser(input: {
  full_name: string;
  email: string;
  phone: string;
  role: "LANDLORD" | "TENANT";
  password: string;
}): Promise<{ session?: AuthSession; error?: string }> {
  await dbEngine.init();
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = dbEngine.queryOne<{ id: number }>(
    "SELECT id FROM users WHERE lower(email) = ?",
    [normalizedEmail]
  );
  if (existing) {
    return { error: "Email này đã được đăng ký trong hệ thống." };
  }

  const salt = generateRandomSalt();
  const hash = await hashPassword(input.password, salt);

  const res = await dbEngine.execute(
    `INSERT INTO users (full_name, email, phone, password_hash, password_salt, role, status)
     VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')`,
    [input.full_name.trim(), normalizedEmail, input.phone.trim(), hash, salt, input.role]
  );

  // If tenant registered, create a linked potential tenant profile automatically
  if (input.role === "TENANT") {
    const tempCccd = "079" + String(Date.now()).slice(-9);
    await dbEngine.execute(
      `INSERT INTO tenants (user_id, full_name, cccd, phone, email, status)
       VALUES (?, ?, ?, ?, ?, 'POTENTIAL')`,
      [res.lastInsertId, input.full_name.trim(), tempCccd, input.phone.trim(), normalizedEmail]
    );
  }

  await dbEngine.logAudit(
    { id: res.lastInsertId, email: normalizedEmail, role: input.role },
    "REGISTER",
    "users",
    res.lastInsertId,
    `Đăng ký tài khoản mới (${input.role})`
  );

  return loginUser(normalizedEmail, input.password);
}

export async function requestPasswordReset(
  email: string
): Promise<{ otp?: string; error?: string }> {
  await dbEngine.init();
  const normalizedEmail = email.trim().toLowerCase();
  const user = dbEngine.queryOne<DbUserRow>(
    "SELECT * FROM users WHERE lower(email) = ?",
    [normalizedEmail]
  );
  if (!user) {
    return { error: "Không tìm thấy tài khoản nào với email này." };
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  await dbEngine.execute(
    "UPDATE users SET reset_token = ?, reset_expires_at = ? WHERE id = ?",
    [otp, expiresAt, user.id]
  );

  await dbEngine.logAudit(
    { id: user.id, email: user.email, role: user.role },
    "PASSWORD_RESET_REQUEST",
    "users",
    user.id,
    "Yêu cầu mã OTP khôi phục mật khẩu (hiệu lực 15 phút)"
  );

  return { otp };
}

export async function confirmPasswordReset(
  email: string,
  otp: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  await dbEngine.init();
  const normalizedEmail = email.trim().toLowerCase();
  const user = dbEngine.queryOne<DbUserRow>(
    "SELECT * FROM users WHERE lower(email) = ?",
    [normalizedEmail]
  );
  if (!user || !user.reset_token) {
    return { ok: false, error: "Yêu cầu khôi phục không hợp lệ." };
  }
  if (user.reset_token !== otp.trim()) {
    return { ok: false, error: "Mã OTP không chính xác." };
  }
  if (user.reset_expires_at && new Date(user.reset_expires_at).getTime() < Date.now()) {
    return { ok: false, error: "Mã OTP đã hết hạn. Vui lòng yêu cầu lại." };
  }

  const salt = generateRandomSalt();
  const hash = await hashPassword(newPassword, salt);

  await dbEngine.execute(
    `UPDATE users SET password_hash = ?, password_salt = ?, reset_token = NULL, reset_expires_at = NULL
     WHERE id = ?`,
    [hash, salt, user.id]
  );

  await dbEngine.logAudit(
    { id: user.id, email: user.email, role: user.role },
    "PASSWORD_RESET_SUCCESS",
    "users",
    user.id,
    "Đổi mật khẩu thành công qua mã OTP"
  );

  return { ok: true };
}

export async function restoreSession(): Promise<AuthSession | null> {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    const verified = await verifySessionToken(parsed.token);
    if (!verified) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    await dbEngine.init();
    const userRow = dbEngine.queryOne<User>(
      "SELECT id, full_name, email, phone, role, status, created_at FROM users WHERE id = ?",
      [parsed.user.id]
    );
    if (!userRow || userRow.status === "LOCKED") {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    const tenantRow = dbEngine.queryOne<{ id: number }>(
      "SELECT id FROM tenants WHERE user_id = ? LIMIT 1",
      [userRow.id]
    );
    return {
      ...parsed,
      user: userRow,
      tenant_id: tenantRow?.id ?? null,
    };
  } catch {
    return null;
  }
}

export function logoutUser(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
}

export function isManagerRole(role: UserRole | undefined): boolean {
  return role === "ADMIN" || role === "LANDLORD";
}

const MANAGER_ONLY_ROUTES = [
  "/dashboard/properties",
  "/dashboard/tenants",
  "/dashboard/services",
  "/dashboard/finance",
  "/dashboard/reports",
  "/dashboard/bookings",
  "/dashboard/ai-assistant",
  "/dashboard/sql-studio",
];

const ADMIN_ONLY_ROUTES = ["/dashboard/users"];

export function canAccessRoute(role: UserRole | undefined, pathname: string): boolean {
  if (!role) return false;
  if (ADMIN_ONLY_ROUTES.some((r) => pathname.startsWith(r))) {
    return role === "ADMIN";
  }
  if (MANAGER_ONLY_ROUTES.some((r) => pathname.startsWith(r))) {
    return role === "ADMIN" || role === "LANDLORD";
  }
  return true;
}
