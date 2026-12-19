"use client";

import React, { useMemo } from "react";
import { Lock, Unlock } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import type { AuditLog, User } from "@/lib/types";

export default function UsersPage() {
  const { dbReady, session, refreshTick } = useApp();

  const { users, logs } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady()) {
      return { users: [] as User[], logs: [] as AuditLog[] };
    }
    const uList = dbEngine.query<User>(
      "SELECT id, full_name, email, phone, role, status, created_at FROM users ORDER BY id ASC"
    );
    const lList = dbEngine.query<AuditLog>(
      "SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 20"
    );
    return { users: uList, logs: lList };
  }, [dbReady, refreshTick]);

  const toggleStatus = async (u: User) => {
    if (u.id === session?.user.id) return;
    const next = u.status === "ACTIVE" ? "LOCKED" : "ACTIVE";
    await dbEngine.execute("UPDATE users SET status = ? WHERE id = ?", [next, u.id]);
    await dbEngine.logAudit(
      session?.user ?? null,
      next === "LOCKED" ? "LOCK_USER" : "UNLOCK_USER",
      "users",
      u.id,
      `Đổi trạng thái tài khoản ${u.email} sang ${next}`
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
          Tài khoản, Phân quyền RBAC & Nhật ký kiểm toán
        </h1>
        <p className="text-[13px] text-[#737373]">
          Quản trị người dùng 3 vai trò (ADMIN, LANDLORD, TENANT) và theo dõi nhật ký bảo mật.
        </p>
      </div>

      <div className="urbn-card overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#EBEBEB] text-[11px] text-[#737373] uppercase tracking-wider bg-[#FAFAFA]">
              <th className="py-3 px-4 font-semibold">Họ tên / Email</th>
              <th className="py-3 px-4 font-semibold">SĐT</th>
              <th className="py-3 px-4 font-semibold">Vai trò</th>
              <th className="py-3 px-4 font-semibold">Trạng thái</th>
              <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0F0]">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-[#FAFAFA]">
                <td className="py-3 px-4">
                  <div className="font-semibold text-[#111111]">{u.full_name}</div>
                  <div className="text-[11px] text-[#737373]">{u.email}</div>
                </td>
                <td className="py-3 px-4 tabular-nums">{u.phone}</td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded-[4px] bg-[#F5F5F5] text-[11px] font-semibold">
                    {u.role}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded-[4px] text-[11px] font-medium ${
                      u.status === "ACTIVE"
                        ? "bg-[#F0FDF4] text-[#16A34A]"
                        : "bg-[#FEF2F2] text-[#DC2626]"
                    }`}
                  >
                    {u.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  {u.id !== session?.user.id && (
                    <button
                      onClick={() => toggleStatus(u)}
                      className="urbn-btn-secondary text-[11px] py-1 px-2.5"
                    >
                      {u.status === "ACTIVE" ? (
                        <>
                          <Lock className="w-3 h-3" /> Khóa
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3 h-3" /> Mở khóa
                        </>
                      )}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="urbn-card overflow-x-auto">
        <div className="px-4 py-3 border-b border-[#EBEBEB] text-[14px] font-semibold">
          Nhật ký bảo mật (Audit Logs)
        </div>
        <table className="w-full text-left text-[12px]">
          <thead>
            <tr className="border-b border-[#EBEBEB] text-[11px] text-[#737373] bg-[#FAFAFA]">
              <th className="py-2.5 px-4 font-semibold">Thời gian</th>
              <th className="py-2.5 px-4 font-semibold">Tài khoản</th>
              <th className="py-2.5 px-4 font-semibold">Hành động</th>
              <th className="py-2.5 px-4 font-semibold">Chi tiết</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0F0]">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="py-2.5 px-4 text-[#737373] tabular-nums whitespace-nowrap">
                  {l.created_at}
                </td>
                <td className="py-2.5 px-4 font-medium">{l.user_email}</td>
                <td className="py-2.5 px-4 font-mono text-[11px]">{l.action}</td>
                <td className="py-2.5 px-4 text-[#525252]">{l.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
