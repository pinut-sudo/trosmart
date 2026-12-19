"use client";

import React, { useState } from "react";
import Link from "next/link";
import { KeyRound, ArrowLeft, CheckCircle2 } from "lucide-react";
import { confirmPasswordReset, requestPasswordReset } from "@/lib/auth/session";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState("nguoithue@trosmart.vn");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await requestPasswordReset(email);
    if (res.error || !res.otp) {
      setError(res.error ?? "Không thể gửi mã OTP");
      return;
    }
    setGeneratedOtp(res.otp);
    setStep(2);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setError("Mật khẩu mới cần tối thiểu 8 ký tự, gồm chữ hoa và chữ số.");
      return;
    }
    const res = await confirmPasswordReset(email, otpInput, newPassword);
    if (!res.ok) {
      setError(res.error ?? "Không thể đặt lại mật khẩu");
      return;
    }
    setStep(3);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-lg border border-slate-200 p-8">
        <Link href="/login" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-brand-600 mb-4">
          <ArrowLeft className="w-3.5 h-3.5" /> Quay lại đăng nhập
        </Link>

        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Khôi phục mật khẩu</h1>
            <p className="text-xs text-slate-500">Xác thực bằng mã OTP có hiệu lực 15 phút</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        {step === 1 && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email tài khoản *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm"
            >
              Gửi mã OTP khôi phục
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleConfirm} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              Mã OTP mô phỏng gửi tới <strong>{email}</strong>:{" "}
              <span className="font-mono font-bold text-base tracking-widest ml-1">{generatedOtp}</span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nhập mã OTP (6 số)</label>
              <input
                required
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                placeholder="123456"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu mới</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Tối thiểu 8 ký tự, 1 chữ hoa, 1 số"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm"
            >
              Đặt lại mật khẩu
            </button>
          </form>
        )}

        {step === 3 && (
          <div className="text-center py-4 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h2 className="font-bold text-slate-900">Đổi mật khẩu thành công!</h2>
            <p className="text-xs text-slate-600">
              Mật khẩu mới đã được băm PBKDF2-SHA256 và cập nhật vào bảng <code className="bg-slate-100 px-1 rounded">users</code>.
            </p>
            <Link
              href="/login"
              className="inline-block px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold"
            >
              Đăng nhập ngay
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
