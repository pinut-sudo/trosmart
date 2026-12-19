"use client";

import React, { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { Modal } from "@/components/Modal";
import { tenantSchema } from "@/lib/validation/schemas";
import type { Tenant } from "@/lib/types";

export default function TenantsPage() {
  const { dbReady, refreshTick } = useApp();
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Tenant | null>(null);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    full_name: "",
    cccd: "",
    dob: "2002-01-01",
    gender: "Nam" as "Nam" | "Nữ" | "Khác",
    phone: "",
    email: "",
    hometown: "",
    occupation: "",
    emergency_contact: "",
    rental_history: "",
    status: "ACTIVE" as "ACTIVE" | "MOVED_OUT" | "POTENTIAL",
  });

  const tenants = useMemo(() => {
    if (!dbReady || !dbEngine.isReady()) return [] as Tenant[];
    return dbEngine.query<Tenant>(`
      SELECT t.*,
             (SELECT r.room_code FROM contracts c JOIN rooms r ON c.room_id = r.id
              WHERE c.tenant_id = t.id AND c.status = 'ACTIVE' LIMIT 1) AS current_room
      FROM tenants t
      ORDER BY t.id DESC
    `);
  }, [dbReady, refreshTick]);

  const filtered = tenants.filter((t) =>
    `${t.full_name} ${t.phone} ${t.cccd} ${t.current_room ?? ""}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  const openCreate = () => {
    setEditing(null);
    setError("");
    setForm({
      full_name: "",
      cccd: "",
      dob: "2002-01-01",
      gender: "Nam",
      phone: "",
      email: "",
      hometown: "",
      occupation: "",
      emergency_contact: "",
      rental_history: "",
      status: "ACTIVE",
    });
    setModalOpen(true);
  };

  const openEdit = (t: Tenant) => {
    setEditing(t);
    setError("");
    setForm({
      full_name: t.full_name,
      cccd: t.cccd,
      dob: t.dob,
      gender: t.gender,
      phone: t.phone,
      email: t.email,
      hometown: t.hometown,
      occupation: t.occupation,
      emergency_contact: t.emergency_contact,
      rental_history: t.rental_history,
      status: t.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = tenantSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ");
      return;
    }
    const d = parsed.data;
    try {
      if (editing) {
        await dbEngine.execute(
          `UPDATE tenants SET full_name=?, cccd=?, dob=?, gender=?, phone=?, email=?, hometown=?, occupation=?, emergency_contact=?, rental_history=?, status=? WHERE id=?`,
          [
            d.full_name,
            d.cccd,
            d.dob,
            d.gender,
            d.phone,
            d.email,
            d.hometown,
            d.occupation,
            d.emergency_contact,
            d.rental_history,
            d.status,
            editing.id,
          ]
        );
      } else {
        await dbEngine.execute(
          `INSERT INTO tenants (full_name, cccd, dob, gender, phone, email, hometown, occupation, emergency_contact, rental_history, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            d.full_name,
            d.cccd,
            d.dob,
            d.gender,
            d.phone,
            d.email,
            d.hometown,
            d.occupation,
            d.emergency_contact,
            d.rental_history,
            d.status,
          ]
        );
      }
      setModalOpen(false);
    } catch {
      setError("Số CCCD đã tồn tại trong hệ thống.");
    }
  };

  const handleDelete = async (t: Tenant) => {
    if (!window.confirm(`Xóa hồ sơ người thuê ${t.full_name}?`)) return;
    try {
      await dbEngine.execute("DELETE FROM tenants WHERE id = ?", [t.id]);
    } catch {
      alert("Không thể xóa người thuê đang có hợp đồng hoặc hóa đơn liên kết.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
            Quản lý Người thuê
          </h1>
          <p className="text-[13px] text-[#737373]">
            Hồ sơ cư trú, CCCD, liên hệ khẩn cấp và lịch sử thuê phòng.
          </p>
        </div>
        <button onClick={openCreate} className="urbn-btn-primary text-xs">
          <Plus className="w-4 h-4" /> Thêm người thuê
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-3.5 h-3.5 text-[#8A8A8A] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm theo họ tên, CCCD, SĐT, phòng..."
          className="urbn-input pl-8 py-1.5 text-xs"
        />
      </div>

      <div className="urbn-card overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#EBEBEB] text-[11px] text-[#737373] uppercase tracking-wider bg-[#FAFAFA]">
              <th className="py-3 px-4 font-semibold">Người thuê</th>
              <th className="py-3 px-4 font-semibold">CCCD / Liên hệ</th>
              <th className="py-3 px-4 font-semibold">Phòng hiện tại</th>
              <th className="py-3 px-4 font-semibold">Nghề nghiệp & Quê quán</th>
              <th className="py-3 px-4 font-semibold">Trạng thái</th>
              <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0F0]">
            {filtered.map((t) => (
              <tr key={t.id} className="hover:bg-[#FAFAFA]">
                <td className="py-3 px-4">
                  <div className="font-semibold text-[#111111]">{t.full_name}</div>
                  <div className="text-[11px] text-[#8A8A8A]">{t.email || "Chưa có email"}</div>
                </td>
                <td className="py-3 px-4 tabular-nums">
                  <div className="text-[#111111]">{t.cccd}</div>
                  <div className="text-[11px] text-[#737373]">{t.phone}</div>
                </td>
                <td className="py-3 px-4">
                  {t.current_room ? (
                    <span className="px-2 py-0.5 rounded-[4px] bg-[#111111] text-white text-[11px] font-medium">
                      {t.current_room}
                    </span>
                  ) : (
                    <span className="text-[12px] text-[#8A8A8A]">—</span>
                  )}
                </td>
                <td className="py-3 px-4">
                  <div className="text-[#111111]">{t.occupation || "—"}</div>
                  <div className="text-[11px] text-[#737373]">{t.hometown || "—"}</div>
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-[4px] text-[11px] font-medium ${
                      t.status === "ACTIVE"
                        ? "bg-[#F0FDF4] text-[#16A34A]"
                        : t.status === "POTENTIAL"
                        ? "bg-[#F5F5F5] text-[#525252]"
                        : "bg-[#FAFAFA] text-[#8A8A8A]"
                    }`}
                  >
                    {t.status === "ACTIVE"
                      ? "Đang ở"
                      : t.status === "POTENTIAL"
                      ? "Tiềm năng"
                      : "Đã chuyển đi"}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    onClick={() => openEdit(t)}
                    className="p-1.5 text-[#737373] hover:text-[#111111]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(t)}
                    className="p-1.5 text-[#737373] hover:text-[#DC2626]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Chỉnh sửa hồ sơ người thuê" : "Thêm người thuê mới"}
        maxWidth="lg"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          {error && (
            <div className="p-3 rounded-[5px] bg-[#FEF2F2] text-xs text-[#DC2626]">{error}</div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Họ và tên *</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="urbn-input"
              />
            </div>
            <div>
              <label className="urbn-label">Số CCCD *</label>
              <input
                type="text"
                required
                value={form.cccd}
                onChange={(e) => setForm({ ...form, cccd: e.target.value })}
                className="urbn-input tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="urbn-label">Số điện thoại *</label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="urbn-input"
              />
            </div>
            <div>
              <label className="urbn-label">Giới tính</label>
              <select
                value={form.gender}
                onChange={(e) =>
                  setForm({ ...form, gender: e.target.value as "Nam" | "Nữ" | "Khác" })
                }
                className="urbn-input"
              >
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </div>
            <div>
              <label className="urbn-label">Trạng thái</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as "ACTIVE" | "MOVED_OUT" | "POTENTIAL",
                  })
                }
                className="urbn-input"
              >
                <option value="ACTIVE">Đang ở</option>
                <option value="POTENTIAL">Tiềm năng</option>
                <option value="MOVED_OUT">Đã chuyển đi</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="urbn-input"
              />
            </div>
            <div>
              <label className="urbn-label">Nghề nghiệp</label>
              <input
                type="text"
                value={form.occupation}
                onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                className="urbn-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Quê quán</label>
              <input
                type="text"
                value={form.hometown}
                onChange={(e) => setForm({ ...form, hometown: e.target.value })}
                className="urbn-input"
              />
            </div>
            <div>
              <label className="urbn-label">Liên hệ khẩn cấp</label>
              <input
                type="text"
                value={form.emergency_contact}
                onChange={(e) => setForm({ ...form, emergency_contact: e.target.value })}
                className="urbn-input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="urbn-btn-secondary">
              Hủy
            </button>
            <button type="submit" className="urbn-btn-primary">
              Lưu hồ sơ
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
