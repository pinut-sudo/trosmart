"use client";

import React, { useMemo, useState } from "react";
import { Plus, RefreshCw, FileX2, AlertCircle } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { Modal } from "@/components/Modal";
import { daysUntil, formatDateVN, formatVND } from "@/lib/utils";
import { contractSchema } from "@/lib/validation/schemas";
import type { Contract, Room, Tenant } from "@/lib/types";

export default function ContractsPage() {
  const { dbReady, session, refreshTick } = useApp();
  const isManager = session?.user.role !== "TENANT";

  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    room_id: 0,
    tenant_id: 0,
    start_date: "2026-12-20",
    end_date: "2027-12-20",
    monthly_rent: 3500000,
    deposit_amount: 3500000,
    payment_day: 5,
    terms: "Hợp đồng thuê phòng 12 tháng, đặt cọc 1 tháng tiền phòng.",
  });

  const { contracts, vacantRooms, tenants } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady() || !session) {
      return { contracts: [] as Contract[], vacantRooms: [] as Room[], tenants: [] as Tenant[] };
    }
    const whereClause = session.user.role === "TENANT" ? "WHERE c.tenant_id = ?" : "";
    const params = session.user.role === "TENANT" ? [session.tenant_id ?? -1] : [];

    const list = dbEngine.query<Contract>(
      `SELECT c.*, r.room_code, p.name AS property_name, t.full_name AS tenant_name, t.phone AS tenant_phone
       FROM contracts c
       JOIN rooms r ON c.room_id = r.id
       JOIN properties p ON r.property_id = p.id
       JOIN tenants t ON c.tenant_id = t.id
       ${whereClause}
       ORDER BY CASE WHEN c.status='ACTIVE' THEN 0 ELSE 1 END, c.end_date ASC`,
      params
    );
    const vRooms = dbEngine.query<Room>(
      "SELECT * FROM rooms WHERE status IN ('AVAILABLE', 'RESERVED') ORDER BY room_code"
    );
    const tList = dbEngine.query<Tenant>("SELECT * FROM tenants ORDER BY full_name");
    return { contracts: list, vacantRooms: vRooms, tenants: tList };
  }, [dbReady, session, refreshTick]);

  const openCreate = () => {
    const firstRoom = vacantRooms[0];
    setError("");
    setForm({
      room_id: firstRoom?.id ?? 0,
      tenant_id: tenants[0]?.id ?? 0,
      start_date: "2026-12-20",
      end_date: "2027-12-20",
      monthly_rent: firstRoom?.base_price ?? 3500000,
      deposit_amount: firstRoom?.base_price ?? 3500000,
      payment_day: 5,
      terms: "Hợp đồng thuê phòng 12 tháng, đặt cọc 1 tháng tiền phòng.",
    });
    setModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = contractSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ");
      return;
    }
    const d = parsed.data;
    const code = `HD-2026-${String(Date.now()).slice(-3)}`;

    await dbEngine.runTransaction(() => {
      dbEngine.query(
        `INSERT INTO contracts (contract_code, room_id, tenant_id, start_date, end_date, monthly_rent, deposit_amount, payment_day, status, terms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?)`,
        [
          code,
          d.room_id,
          d.tenant_id,
          d.start_date,
          d.end_date,
          d.monthly_rent,
          d.deposit_amount,
          d.payment_day,
          d.terms,
        ]
      );
      dbEngine.query("UPDATE rooms SET status = 'OCCUPIED', is_public_listed = 0 WHERE id = ?", [
        d.room_id,
      ]);
      dbEngine.query("UPDATE tenants SET status = 'ACTIVE' WHERE id = ?", [d.tenant_id]);
    });
    setModalOpen(false);
  };

  const handleRenew = async (c: Contract) => {
    const d = new Date(c.end_date + "T00:00:00");
    d.setMonth(d.getMonth() + 6);
    const nextEnd = d.toISOString().slice(0, 10);
    await dbEngine.execute("UPDATE contracts SET end_date = ? WHERE id = ?", [nextEnd, c.id]);
  };

  const handleTerminate = async (c: Contract) => {
    if (!window.confirm(`Thanh lý hợp đồng ${c.contract_code} và trả phòng ${c.room_code}?`)) return;
    await dbEngine.runTransaction(() => {
      dbEngine.query(
        `UPDATE contracts SET status = 'TERMINATED', terminated_at = datetime('now'), refund_amount = deposit_amount WHERE id = ?`,
        [c.id]
      );
      dbEngine.query("UPDATE rooms SET status = 'AVAILABLE', is_public_listed = 1 WHERE id = ?", [
        c.room_id,
      ]);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
            Hợp đồng thuê phòng
          </h1>
          <p className="text-[13px] text-[#737373]">
            Quản lý kỳ hạn hợp đồng, tự động cảnh báo sắp hết hạn trong 30 ngày và thanh lý hoàn cọc.
          </p>
        </div>
        {isManager && (
          <button
            onClick={openCreate}
            disabled={vacantRooms.length === 0}
            className="urbn-btn-primary text-xs"
          >
            <Plus className="w-4 h-4" /> Lập hợp đồng mới
          </button>
        )}
      </div>

      <div className="urbn-card overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#EBEBEB] text-[11px] text-[#737373] uppercase tracking-wider bg-[#FAFAFA]">
              <th className="py-3 px-4 font-semibold">Mã HĐ / Phòng</th>
              <th className="py-3 px-4 font-semibold">Người thuê</th>
              <th className="py-3 px-4 font-semibold">Thời hạn</th>
              <th className="py-3 px-4 font-semibold">Giá thuê & Cọc</th>
              <th className="py-3 px-4 font-semibold">Trạng thái</th>
              {isManager && <th className="py-3 px-4 font-semibold text-right">Thao tác</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0F0]">
            {contracts.map((c) => {
              const remain = daysUntil(c.end_date);
              const expiringSoon = c.status === "ACTIVE" && remain >= 0 && remain <= 30;
              return (
                <tr key={c.id} className="hover:bg-[#FAFAFA]">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#111111]">{c.contract_code}</div>
                    <div className="text-[11px] text-[#737373]">
                      Phòng {c.room_code} · {c.property_name}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#111111]">{c.tenant_name}</div>
                    <div className="text-[11px] text-[#737373]">{c.tenant_phone}</div>
                  </td>
                  <td className="py-3 px-4 tabular-nums">
                    <div>
                      {formatDateVN(c.start_date)} → {formatDateVN(c.end_date)}
                    </div>
                    {expiringSoon && (
                      <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B45309] mt-0.5">
                        <AlertCircle className="w-3 h-3" /> Sắp hết hạn (còn {remain} ngày)
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 tabular-nums">
                    <div className="font-semibold text-[#111111]">{formatVND(c.monthly_rent)}</div>
                    <div className="text-[11px] text-[#737373]">
                      Cọc: {formatVND(c.deposit_amount)}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-[4px] text-[11px] font-medium ${
                        c.status === "ACTIVE"
                          ? "bg-[#F0FDF4] text-[#16A34A]"
                          : "bg-[#F5F5F5] text-[#737373]"
                      }`}
                    >
                      {c.status === "ACTIVE" ? "Đang hiệu lực" : "Đã thanh lý"}
                    </span>
                  </td>
                  {isManager && (
                    <td className="py-3 px-4 text-right">
                      {c.status === "ACTIVE" && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleRenew(c)}
                            className="px-2.5 py-1 rounded-[4px] border border-[#E5E5E5] text-[11px] font-medium hover:bg-[#F5F5F5] inline-flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" /> +6 tháng
                          </button>
                          <button
                            onClick={() => handleTerminate(c)}
                            className="px-2.5 py-1 rounded-[4px] border border-[#FEE2E2] text-[#DC2626] text-[11px] font-medium hover:bg-[#FEF2F2] inline-flex items-center gap-1"
                          >
                            <FileX2 className="w-3 h-3" /> Thanh lý
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Lập hợp đồng thuê mới"
        maxWidth="lg"
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          {error && (
            <div className="p-3 rounded-[5px] bg-[#FEF2F2] text-xs text-[#DC2626]">{error}</div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Chọn phòng trống *</label>
              <select
                value={form.room_id}
                onChange={(e) => {
                  const rid = Number(e.target.value);
                  const rm = vacantRooms.find((r) => r.id === rid);
                  setForm({
                    ...form,
                    room_id: rid,
                    monthly_rent: rm?.base_price ?? form.monthly_rent,
                    deposit_amount: rm?.base_price ?? form.deposit_amount,
                  });
                }}
                className="urbn-input"
              >
                {vacantRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.room_code} — {formatVND(r.base_price)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="urbn-label">Người thuê *</label>
              <select
                value={form.tenant_id}
                onChange={(e) => setForm({ ...form, tenant_id: Number(e.target.value) })}
                className="urbn-input"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name} ({t.phone})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Ngày bắt đầu *</label>
              <input
                type="date"
                required
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="urbn-input"
              />
            </div>
            <div>
              <label className="urbn-label">Ngày kết thúc *</label>
              <input
                type="date"
                required
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className="urbn-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="urbn-label">Giá thuê / tháng</label>
              <input
                type="number"
                value={form.monthly_rent}
                onChange={(e) => setForm({ ...form, monthly_rent: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
            </div>
            <div>
              <label className="urbn-label">Tiền đặt cọc</label>
              <input
                type="number"
                value={form.deposit_amount}
                onChange={(e) => setForm({ ...form, deposit_amount: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
            </div>
            <div>
              <label className="urbn-label">Ngày đóng tiền</label>
              <input
                type="number"
                min={1}
                max={28}
                value={form.payment_day}
                onChange={(e) => setForm({ ...form, payment_day: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="urbn-label">Điều khoản</label>
            <textarea
              rows={2}
              value={form.terms}
              onChange={(e) => setForm({ ...form, terms: e.target.value })}
              className="urbn-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="urbn-btn-secondary">
              Hủy
            </button>
            <button type="submit" className="urbn-btn-primary">
              Ký hợp đồng
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
