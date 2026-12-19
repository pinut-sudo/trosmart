"use client";

import React, { useMemo, useState } from "react";
import { Plus, Wrench } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { Modal } from "@/components/Modal";
import { formatVND } from "@/lib/utils";
import { maintenanceSchema } from "@/lib/validation/schemas";
import type { MaintenanceRequest, Room } from "@/lib/types";

export default function MaintenancePage() {
  const { dbReady, session, refreshTick } = useApp();
  const isManager = session?.user.role !== "TENANT";

  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    room_id: 5,
    title: "",
    category: "Điện nước",
    description: "",
    priority: "MEDIUM" as "LOW" | "MEDIUM" | "HIGH" | "URGENT",
  });

  const { tickets, rooms } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady() || !session) {
      return { tickets: [] as MaintenanceRequest[], rooms: [] as Room[] };
    }
    const whereClause = session.user.role === "TENANT" ? "WHERE m.tenant_id = ?" : "";
    const params = session.user.role === "TENANT" ? [session.tenant_id ?? -1] : [];

    const list = dbEngine.query<MaintenanceRequest>(
      `SELECT m.*, r.room_code, p.name AS property_name, t.full_name AS tenant_name
       FROM maintenance_requests m
       JOIN rooms r ON m.room_id = r.id
       JOIN properties p ON r.property_id = p.id
       LEFT JOIN tenants t ON m.tenant_id = t.id
       ${whereClause}
       ORDER BY m.created_at DESC`,
      params
    );
    const rms = dbEngine.query<Room>(
      session.user.role === "TENANT"
        ? `SELECT r.* FROM rooms r JOIN contracts c ON c.room_id = r.id WHERE c.tenant_id = ? AND c.status = 'ACTIVE'`
        : `SELECT * FROM rooms ORDER BY room_code`,
      params
    );
    return { tickets: list, rooms: rms };
  }, [dbReady, session, refreshTick]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = maintenanceSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dữ liệu chưa hợp lệ");
      return;
    }
    const d = parsed.data;
    const code = `SC-2026-${String(Date.now()).slice(-3)}`;
    await dbEngine.execute(
      `INSERT INTO maintenance_requests (ticket_code, room_id, tenant_id, title, category, description, priority, status, estimated_cost, actual_cost, assigned_to)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'OPEN', 0, 0, 'Chưa phân công')`,
      [code, d.room_id, session?.tenant_id ?? null, d.title, d.category, d.description, d.priority]
    );
    setModalOpen(false);
  };

  const updateStatus = async (id: number, status: string) => {
    await dbEngine.execute(
      `UPDATE maintenance_requests SET status = ?, resolved_at = CASE WHEN ? = 'RESOLVED' THEN datetime('now') ELSE resolved_at END WHERE id = ?`,
      [status, status, id]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
            Sự cố & Sửa chữa
          </h1>
          <p className="text-[13px] text-[#737373]">
            Tiếp nhận yêu cầu bảo trì từ người thuê và theo dõi tiến độ kỹ thuật viên.
          </p>
        </div>
        <button
          onClick={() => {
            setError("");
            setForm({
              room_id: rooms[0]?.id ?? 5,
              title: "",
              category: "Điện nước",
              description: "",
              priority: "MEDIUM",
            });
            setModalOpen(true);
          }}
          className="urbn-btn-primary text-xs"
        >
          <Plus className="w-4 h-4" /> Gửi yêu cầu sửa chữa
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tickets.map((t) => (
          <div key={t.id} className="urbn-card p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#737373] uppercase tracking-wider">
                  {t.ticket_code} · Phòng {t.room_code}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-[4px] text-[10px] font-semibold ${
                    t.priority === "HIGH" || t.priority === "URGENT"
                      ? "bg-[#FEF2F2] text-[#DC2626]"
                      : "bg-[#F5F5F5] text-[#525252]"
                  }`}
                >
                  {t.priority}
                </span>
              </div>
              <h3 className="text-[15px] font-semibold text-[#111111] mt-1.5 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-[#737373]" /> {t.title}
              </h3>
              <p className="text-[12px] text-[#525252] mt-1.5 leading-relaxed">{t.description}</p>
            </div>

            <div className="pt-3 border-t border-[#F0F0F0] flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <div className="text-[#737373]">
                Phụ trách: <strong className="text-[#111111]">{t.assigned_to}</strong>
                {t.estimated_cost > 0 && ` · Dự kiến ${formatVND(t.estimated_cost)}`}
              </div>
              {isManager ? (
                <select
                  value={t.status}
                  onChange={(e) => updateStatus(t.id, e.target.value)}
                  className="urbn-input w-auto py-1 px-2 text-[11px]"
                >
                  <option value="OPEN">Mới tiếp nhận</option>
                  <option value="IN_PROGRESS">Đang xử lý</option>
                  <option value="RESOLVED">Đã hoàn tất</option>
                  <option value="CLOSED">Đóng phiếu</option>
                </select>
              ) : (
                <span className="px-2 py-0.5 rounded-[4px] bg-[#F5F5F5] text-[11px] font-medium">
                  {t.status}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Gửi yêu cầu sự cố mới" maxWidth="md">
        <form onSubmit={handleCreate} className="space-y-3.5">
          {error && (
            <div className="p-3 rounded-[5px] bg-[#FEF2F2] text-xs text-[#DC2626]">{error}</div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Phòng</label>
              <select
                value={form.room_id}
                onChange={(e) => setForm({ ...form, room_id: Number(e.target.value) })}
                className="urbn-input"
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.room_code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="urbn-label">Mức ưu tiên</label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm({
                    ...form,
                    priority: e.target.value as "LOW" | "MEDIUM" | "HIGH" | "URGENT",
                  })
                }
                className="urbn-input"
              >
                <option value="LOW">Thấp</option>
                <option value="MEDIUM">Trung bình</option>
                <option value="HIGH">Cao</option>
                <option value="URGENT">Khẩn cấp</option>
              </select>
            </div>
          </div>
          <div>
            <label className="urbn-label">Tiêu đề sự cố *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="urbn-input"
              placeholder="Ví dụ: Vòi nước bồn rửa bị rò rỉ"
            />
          </div>
          <div>
            <label className="urbn-label">Mô tả chi tiết *</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="urbn-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="urbn-btn-secondary">
              Hủy
            </button>
            <button type="submit" className="urbn-btn-primary">
              Gửi yêu cầu
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
