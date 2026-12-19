"use client";

import React, { useMemo, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { Modal } from "@/components/Modal";
import { formatVND } from "@/lib/utils";
import { serviceSchema } from "@/lib/validation/schemas";
import type { Property, ServiceItem } from "@/lib/types";

export default function ServicesPage() {
  const { dbReady, refreshTick } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    property_id: 1,
    code: "",
    name: "",
    unit: "Phòng/tháng",
    unit_price: 100000,
    pricing_type: "PER_ROOM" as "PER_UNIT" | "PER_ROOM" | "PER_PERSON",
    description: "",
  });

  const { services, properties } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady()) {
      return { services: [] as ServiceItem[], properties: [] as Property[] };
    }
    const props = dbEngine.query<Property>("SELECT * FROM properties ORDER BY id");
    const list = dbEngine.query<ServiceItem>(`
      SELECT s.*, p.name AS property_name
      FROM services s JOIN properties p ON s.property_id = p.id
      ORDER BY s.property_id, s.id
    `);
    return { services: list, properties: props };
  }, [dbReady, refreshTick]);

  const openCreate = () => {
    setEditing(null);
    setError("");
    setForm({
      property_id: properties[0]?.id ?? 1,
      code: "",
      name: "",
      unit: "Phòng/tháng",
      unit_price: 100000,
      pricing_type: "PER_ROOM",
      description: "",
    });
    setModalOpen(true);
  };

  const openEdit = (s: ServiceItem) => {
    setEditing(s);
    setError("");
    setForm({
      property_id: s.property_id,
      code: s.code,
      name: s.name,
      unit: s.unit,
      unit_price: s.unit_price,
      pricing_type: s.pricing_type,
      description: s.description,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = serviceSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ");
      return;
    }
    const d = parsed.data;
    if (editing) {
      await dbEngine.execute(
        `UPDATE services SET property_id=?, code=?, name=?, unit=?, unit_price=?, pricing_type=?, description=? WHERE id=?`,
        [d.property_id, d.code.toUpperCase(), d.name, d.unit, d.unit_price, d.pricing_type, d.description, editing.id]
      );
    } else {
      await dbEngine.execute(
        `INSERT INTO services (property_id, code, name, unit, unit_price, pricing_type, is_active, description)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
        [d.property_id, d.code.toUpperCase(), d.name, d.unit, d.unit_price, d.pricing_type, d.description]
      );
    }
    setModalOpen(false);
  };

  const handleDelete = async (s: ServiceItem) => {
    if (!window.confirm(`Xóa dịch vụ "${s.name}"?`)) return;
    try {
      await dbEngine.execute("DELETE FROM services WHERE id = ?", [s.id]);
    } catch {
      alert("Không thể xóa dịch vụ đang được gắn với hợp đồng.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
            Dịch vụ & Biểu phí
          </h1>
          <p className="text-[13px] text-[#737373]">
            Thiết lập đơn giá điện, nước, WiFi, giữ xe và vệ sinh cho từng khu trọ.
          </p>
        </div>
        <button onClick={openCreate} className="urbn-btn-primary text-xs">
          <Plus className="w-4 h-4" /> Thêm dịch vụ
        </button>
      </div>

      <div className="urbn-card overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#EBEBEB] text-[11px] text-[#737373] uppercase tracking-wider bg-[#FAFAFA]">
              <th className="py-3 px-4 font-semibold">Mã / Tên dịch vụ</th>
              <th className="py-3 px-4 font-semibold">Khu trọ</th>
              <th className="py-3 px-4 font-semibold">Cách tính</th>
              <th className="py-3 px-4 font-semibold text-right">Đơn giá</th>
              <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0F0]">
            {services.map((s) => (
              <tr key={s.id} className="hover:bg-[#FAFAFA]">
                <td className="py-3 px-4">
                  <div className="font-semibold text-[#111111]">
                    {s.name}{" "}
                    <span className="text-[11px] font-normal text-[#8A8A8A]">({s.code})</span>
                  </div>
                  <div className="text-[11px] text-[#737373]">{s.description}</div>
                </td>
                <td className="py-3 px-4 text-[#525252]">{s.property_name}</td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded-[4px] bg-[#F5F5F5] text-[11px] text-[#525252]">
                    {s.pricing_type === "PER_UNIT"
                      ? "Theo chỉ số"
                      : s.pricing_type === "PER_ROOM"
                      ? "Theo phòng"
                      : "Theo người / xe"}
                  </span>
                </td>
                <td className="py-3 px-4 text-right font-semibold tabular-nums">
                  {formatVND(s.unit_price)}
                  <span className="text-[11px] font-normal text-[#8A8A8A]"> / {s.unit}</span>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    onClick={() => openEdit(s)}
                    className="p-1.5 text-[#737373] hover:text-[#111111]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(s)}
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
        title={editing ? "Chỉnh sửa dịch vụ" : "Thêm dịch vụ mới"}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          {error && (
            <div className="p-3 rounded-[5px] bg-[#FEF2F2] text-xs text-[#DC2626]">{error}</div>
          )}
          <div>
            <label className="urbn-label">Khu trọ</label>
            <select
              value={form.property_id}
              onChange={(e) => setForm({ ...form, property_id: Number(e.target.value) })}
              className="urbn-input"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Mã dịch vụ *</label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="urbn-input uppercase"
                placeholder="WIFI"
              />
            </div>
            <div>
              <label className="urbn-label">Tên dịch vụ *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="urbn-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="urbn-label">Đơn giá (VNĐ)</label>
              <input
                type="number"
                value={form.unit_price}
                onChange={(e) => setForm({ ...form, unit_price: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
            </div>
            <div>
              <label className="urbn-label">Đơn vị</label>
              <input
                type="text"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="urbn-input"
              />
            </div>
            <div>
              <label className="urbn-label">Cách tính</label>
              <select
                value={form.pricing_type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    pricing_type: e.target.value as "PER_UNIT" | "PER_ROOM" | "PER_PERSON",
                  })
                }
                className="urbn-input"
              >
                <option value="PER_UNIT">Theo chỉ số</option>
                <option value="PER_ROOM">Theo phòng</option>
                <option value="PER_PERSON">Theo người/xe</option>
              </select>
            </div>
          </div>
          <div>
            <label className="urbn-label">Mô tả</label>
            <textarea
              rows={2}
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
              Lưu dịch vụ
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
