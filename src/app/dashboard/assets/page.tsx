"use client";

import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { Modal } from "@/components/Modal";
import { formatVND } from "@/lib/utils";
import { assetSchema } from "@/lib/validation/schemas";
import type { AssetItem, Room } from "@/lib/types";

export default function AssetsPage() {
  const { dbReady, session, refreshTick } = useApp();
  const isManager = session?.user.role !== "TENANT";
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    room_id: 5,
    asset_code: "",
    name: "",
    category: "Điện lạnh",
    brand: "",
    purchase_date: "2026-12-01",
    purchase_price: 5000000,
    condition: "NEW" as "NEW" | "GOOD" | "FAIR" | "DAMAGED" | "BROKEN",
    handover_status: "HANDED_OVER" as "HANDED_OVER" | "RETURNED" | "IN_STOCK" | "REPAIRING",
    note: "",
  });

  const { assets, rooms } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady() || !session) {
      return { assets: [] as AssetItem[], rooms: [] as Room[] };
    }
    const whereClause =
      session.user.role === "TENANT"
        ? "WHERE a.room_id IN (SELECT room_id FROM contracts WHERE tenant_id = ? AND status = 'ACTIVE')"
        : "";
    const params = session.user.role === "TENANT" ? [session.tenant_id ?? -1] : [];

    const list = dbEngine.query<AssetItem>(
      `SELECT a.*, r.room_code, p.name AS property_name
       FROM assets a
       JOIN rooms r ON a.room_id = r.id
       JOIN properties p ON r.property_id = p.id
       ${whereClause}
       ORDER BY r.room_code, a.asset_code`,
      params
    );
    const rms = dbEngine.query<Room>("SELECT * FROM rooms ORDER BY room_code");
    return { assets: list, rooms: rms };
  }, [dbReady, session, refreshTick]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = assetSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ");
      return;
    }
    const d = parsed.data;
    try {
      await dbEngine.execute(
        `INSERT INTO assets (room_id, asset_code, name, category, brand, purchase_date, purchase_price, condition, handover_status, handover_date, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          d.room_id,
          d.asset_code.toUpperCase(),
          d.name,
          d.category,
          d.brand,
          d.purchase_date,
          d.purchase_price,
          d.condition,
          d.handover_status,
          "2026-12-19",
          d.note,
        ]
      );
      setModalOpen(false);
    } catch {
      setError("Mã tài sản đã tồn tại.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
            Tài sản & Bàn giao nội thất
          </h1>
          <p className="text-[13px] text-[#737373]">
            Kiểm kê thiết bị theo từng phòng, tình trạng khấu hao và biên bản bàn giao.
          </p>
        </div>
        {isManager && (
          <button onClick={() => setModalOpen(true)} className="urbn-btn-primary text-xs">
            <Plus className="w-4 h-4" /> Thêm tài sản
          </button>
        )}
      </div>

      <div className="urbn-card overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#EBEBEB] text-[11px] text-[#737373] uppercase tracking-wider bg-[#FAFAFA]">
              <th className="py-3 px-4 font-semibold">Mã / Thiết bị</th>
              <th className="py-3 px-4 font-semibold">Phòng</th>
              <th className="py-3 px-4 font-semibold">Hãng / Nhóm</th>
              <th className="py-3 px-4 font-semibold text-right">Giá trị mua</th>
              <th className="py-3 px-4 font-semibold">Tình trạng</th>
              <th className="py-3 px-4 font-semibold">Bàn giao</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0F0]">
            {assets.map((a) => (
              <tr key={a.id} className="hover:bg-[#FAFAFA]">
                <td className="py-3 px-4">
                  <div className="font-semibold text-[#111111]">{a.name}</div>
                  <div className="text-[11px] text-[#8A8A8A]">{a.asset_code}</div>
                </td>
                <td className="py-3 px-4 font-medium">{a.room_code}</td>
                <td className="py-3 px-4 text-[#525252]">
                  {a.brand || "—"} · {a.category}
                </td>
                <td className="py-3 px-4 text-right font-medium tabular-nums">
                  {formatVND(a.purchase_price)}
                </td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded-[4px] bg-[#F5F5F5] text-[11px] font-medium text-[#111111]">
                    {a.condition}
                  </span>
                </td>
                <td className="py-3 px-4 text-[12px] text-[#525252]">{a.handover_status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Thêm tài sản phòng" maxWidth="md">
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
              <label className="urbn-label">Mã tài sản *</label>
              <input
                type="text"
                required
                value={form.asset_code}
                onChange={(e) => setForm({ ...form, asset_code: e.target.value })}
                className="urbn-input uppercase"
                placeholder="TS-A103-02"
              />
            </div>
          </div>
          <div>
            <label className="urbn-label">Tên thiết bị *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="urbn-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Thương hiệu</label>
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="urbn-input"
              />
            </div>
            <div>
              <label className="urbn-label">Giá mua (VNĐ)</label>
              <input
                type="number"
                value={form.purchase_price}
                onChange={(e) => setForm({ ...form, purchase_price: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="urbn-btn-secondary">
              Hủy
            </button>
            <button type="submit" className="urbn-btn-primary">
              Lưu tài sản
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
