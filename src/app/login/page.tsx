"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, KeyRound, ShieldCheck, UserCheck } from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  confirmPasswordReset,
  loginUser,
  registerUser,
  requestPasswordReset,
} from "@/lib/auth/session";
import { loginSchema, registerSchema } from "@/lib/validation/schemas";

const DEMO_ACCOUNTS = [
  { label: "Chủ nhà trọ", email: "chutro@trosmart.vn", pass: "Landlord@123", role: "LANDLORD" },
  { label: "Quản trị viên", email: "admin@trosmart.vn", pass: "Admin@123", role: "ADMIN" },
  { label: "Người thuê", email: "nguoithue@trosmart.vn", pass: "Tenant@123", role: "TENANT" },
];

function LoginContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { setSession } = useApp();

  const [mode, setMode] = useState<"login" | "register" | "reset">(
    searchParams.get("mode") === "register" ? "register" : "login"
  );
  const [email, setEmail] = useState("chutro@trosmart.vn");
  const [password, setPassword] = useState("Landlord@123");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"LANDLORD" | "TENANT">("TENANT");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const valid = loginSchema.safeParse({ email, password });
    if (!valid.success) {
      setError(valid.error.issues[0]?.message ?? "Dữ liệu không hợp lệ");
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginUser(email, password);
      if (res.error || !res.session) {
        setError(res.error ?? "Đăng nhập thất bại.");
      } else {
        setSession(res.session);
        router.push("/dashboard");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const valid = registerSchema.safeParse({
      full_name: fullName,
      email,
      phone,
      role,
      password,
      confirmPassword,
    });
    if (!valid.success) {
      setError(valid.error.issues[0]?.message ?? "Dữ liệu chưa hợp lệ");
      return;
    }
    setSubmitting(true);
    try {
      const res = await registerUser({ full_name: fullName, email, phone, role, password });
      if (res.error || !res.session) {
        setError(res.error ?? "Đăng ký thất bại.");
      } else {
        setSession(res.session);
        router.push("/dashboard");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestOtp = async () => {
    setError("");
    setNotice("");
    const res = await requestPasswordReset(email);
    if (res.error) {
      setError(res.error);
    } else if (res.otp) {
      setGeneratedOtp(res.otp);
      setNotice(`Mã OTP khôi phục (môi trường demo): ${res.otp} — hiệu lực 15 phút.`);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    if (newPassword.length < 8) {
      setError("Mật khẩu mới tối thiểu 8 ký tự.");
      return;
    }
    const res = await confirmPasswordReset(email, otp, newPassword);
    if (!res.ok) {
      setError(res.error ?? "Không thể đặt lại mật khẩu.");
    } else {
      setNotice("Đổi mật khẩu thành công! Bạn có thể đăng nhập ngay.");
      setMode("login");
      setPassword(newPassword);
    }
  };

  return (
    <div className="min-h-screen bg-white grid grid-cols-1 lg:grid-cols-12">
      {/* Left Auth Column */}
      <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="text-[15px] font-bold tracking-[0.12em] uppercase text-[#111111]"
          >
            TROSMART
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[12px] text-[#737373] hover:text-[#111111]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Trang chủ
          </Link>
        </div>

        <div className="my-10 max-w-[380px] w-full mx-auto">
          <div className="grid grid-cols-3 border border-[#EBEBEB] rounded-[6px] p-0.5 mb-7">
            {[
              { id: "login", label: "Đăng nhập" },
              { id: "register", label: "Đăng ký" },
              { id: "reset", label: "Quên MK" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setMode(t.id as "login" | "register" | "reset");
                  setError("");
                  setNotice("");
                }}
                className={`py-2 text-[12px] font-medium rounded-[4px] transition-colors ${
                  mode === t.id
                    ? "bg-[#111111] text-white"
                    : "text-[#737373] hover:text-[#111111]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <h1 className="text-[24px] font-semibold text-[#111111] tracking-[-0.02em]">
            {mode === "login"
              ? "Đăng nhập hệ thống"
              : mode === "register"
              ? "Tạo tài khoản mới"
              : "Khôi phục mật khẩu"}
          </h1>
          <p className="text-[13px] text-[#737373] mt-1">
            {mode === "login"
              ? "Xác thực PBKDF2-SHA256 & Phân quyền RBAC 3 vai trò."
              : mode === "register"
              ? "Đăng ký tài khoản Chủ trọ hoặc Người thuê tức thì."
              : "Nhận mã OTP 6 chữ số để đặt lại mật khẩu an toàn."}
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-[5px] bg-[#FEF2F2] border border-[#FEE2E2] text-xs text-[#DC2626]">
              {error}
            </div>
          )}
          {notice && (
            <div className="mt-4 p-3 rounded-[5px] bg-[#F0FDF4] border border-[#DCFCE7] text-xs text-[#16A34A]">
              {notice}
            </div>
          )}

          {mode === "login" && (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="urbn-label">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="urbn-input"
                  placeholder="chutro@trosmart.vn"
                />
              </div>
              <div>
                <label className="urbn-label">Mật khẩu</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="urbn-input"
                  placeholder="••••••••"
                />
              </div>
              <button type="submit" disabled={submitting} className="w-full urbn-btn-primary py-2.5">
                {submitting ? "Đang xác thực..." : "Đăng nhập"}
              </button>

              {/* Quick Demo Account Selector */}
              <div className="pt-5 border-t border-[#EBEBEB]">
                <div className="text-[11px] font-medium text-[#8A8A8A] uppercase tracking-wider mb-2.5">
                  Tài khoản Demo 1-chạm
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      type="button"
                      key={acc.email}
                      onClick={() => {
                        setEmail(acc.email);
                        setPassword(acc.pass);
                        setError("");
                      }}
                      className={`px-2.5 py-2 rounded-[5px] border text-[11px] font-medium transition-colors text-left ${
                        email === acc.email
                          ? "border-[#111111] bg-[#F7F7F7] text-[#111111]"
                          : "border-[#EBEBEB] text-[#525252] hover:border-[#D4D4D4]"
                      }`}
                    >
                      <div className="font-semibold truncate">{acc.label}</div>
                      <div className="text-[10px] text-[#8A8A8A] truncate">{acc.role}</div>
                    </button>
                  ))}
                </div>
              </div>
            </form>
          )}

          {mode === "register" && (
            <form onSubmit={handleRegister} className="mt-6 space-y-3.5">
              <div>
                <label className="urbn-label">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="urbn-input"
                  placeholder="Nguyễn Văn An"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="urbn-label">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="urbn-input"
                    placeholder="an@gmail.com"
                  />
                </div>
                <div>
                  <label className="urbn-label">Số điện thoại</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="urbn-input"
                    placeholder="0901234567"
                  />
                </div>
              </div>
              <div>
                <label className="urbn-label">Vai trò</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "LANDLORD" | "TENANT")}
                  className="urbn-input"
                >
                  <option value="TENANT">Người thuê trọ</option>
                  <option value="LANDLORD">Chủ nhà trọ</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="urbn-label">Mật khẩu</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="urbn-input"
                    placeholder="Tối thiểu 8 ký tự"
                  />
                </div>
                <div>
                  <label className="urbn-label">Xác nhận MK</label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="urbn-input"
                    placeholder="Nhập lại"
                  />
                </div>
              </div>
              <button type="submit" disabled={submitting} className="w-full urbn-btn-primary py-2.5">
                <UserCheck className="w-4 h-4" />
                {submitting ? "Đang tạo tài khoản..." : "Đăng ký ngay"}
              </button>
            </form>
          )}

          {mode === "reset" && (
            <form onSubmit={handleConfirmReset} className="mt-6 space-y-4">
              <div>
                <label className="urbn-label">Email tài khoản</label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="urbn-input flex-1"
                    placeholder="chutro@trosmart.vn"
                  />
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    className="urbn-btn-secondary text-xs shrink-0"
                  >
                    Gửi OTP
                  </button>
                </div>
              </div>
              {generatedOtp && (
                <>
                  <div>
                    <label className="urbn-label">Mã OTP (6 số)</label>
                    <input
                      type="text"
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      className="urbn-input tabular-nums"
                      placeholder="Nhập mã OTP"
                    />
                  </div>
                  <div>
                    <label className="urbn-label">Mật khẩu mới</label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="urbn-input"
                      placeholder="Tối thiểu 8 ký tự"
                    />
                  </div>
                  <button type="submit" className="w-full urbn-btn-primary py-2.5">
                    <KeyRound className="w-4 h-4" /> Xác nhận đổi mật khẩu
                  </button>
                </>
              )}
            </form>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px] text-[#8A8A8A]">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>SQLite WASM IndexedDB Persistence · 17 bảng chuẩn 3NF</span>
        </div>
      </div>

      {/* Right Architectural Showcase Panel */}
      <div className="hidden lg:block lg:col-span-7 relative bg-[#111111] overflow-hidden">
        <img
          src="/images/hero-architecture.jpg"
          alt="TroSmart Architecture"
          className="absolute inset-0 w-full h-full object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/20" />
        <div className="relative z-10 h-full flex flex-col justify-end p-14 text-white max-w-2xl">
          <div className="text-[11px] uppercase tracking-[0.14em] text-white/70 font-semibold">
            Architectural Property Platform
          </div>
          <h2 className="text-[36px] font-bold tracking-[-0.03em] leading-[1.15] mt-2">
            Vận hành nhà trọ tối giản, minh bạch và chính xác bằng dữ liệu.
          </h2>
          <div className="mt-8 grid grid-cols-3 gap-6 border-t border-white/15 pt-6">
            <div>
              <div className="text-[24px] font-semibold tabular-nums">14+</div>
              <div className="text-[12px] text-white/70">Phân hệ nghiệp vụ</div>
            </div>
            <div>
              <div className="text-[24px] font-semibold tabular-nums">AI OCR</div>
              <div className="text-[12px] text-white/70">Đọc chỉ số điện nước</div>
            </div>
            <div>
              <div className="text-[24px] font-semibold tabular-nums">SQL</div>
              <div className="text-[12px] text-white/70">Truy vấn & Dự báo OLS</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center text-xs text-[#737373]">
          Đang tải...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
