"use client";

import React, { useMemo, useState } from "react";
import { Building2, Plus, Pencil, Trash2, Layers } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { Modal } from "@/components/Modal";
import { formatVND } from "@/lib/utils";
import { propertySchema } from "@/lib/validation/schemas";
import type { Floor, Property } from "@/lib/types";

export default function PropertiesPage() {
  const { dbReady, session, refreshTick } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Property | null>(null);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    address: "",
    ward: "",
    district: "",
    city: "TP. Hồ Chí Minh",
    total_floors: 3,
    electricity_price: 3500,
    water_price: 18000,
    rules: "",
    description: "",
  });

  const { properties, floors, roomCounts } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady()) {
      return {
        properties: [] as Property[],
        floors: [] as Floor[],
        roomCounts: new Map<number, { total: number; occupied: number }>(),
      };
    }
    const props = dbEngine.query<Property>("SELECT * FROM properties ORDER BY id ASC");
    const fls = dbEngine.query<Floor>("SELECT * FROM floors ORDER BY property_id, floor_number");
    const counts = dbEngine.query<{ property_id: number; total: number; occupied: number }>(`
      SELECT property_id, COUNT(*) AS total,
             SUM(CASE WHEN status = 'OCCUPIED' THEN 1 ELSE 0 END) AS occupied
      FROM rooms GROUP BY property_id
    `);
    const map = new Map<number, { total: number; occupied: number }>();
    counts.forEach((c) => map.set(c.property_id, { total: c.total, occupied: c.occupied }));
    return { properties: props, floors: fls, roomCounts: map };
  }, [dbReady, refreshTick]);

  const openCreate = () => {
    setEditing(null);
    setError("");
    setForm({
      name: "",
      address: "",
      ward: "",
      district: "",
      city: "TP. Hồ Chí Minh",
      total_floors: 3,
      electricity_price: 3500,
      water_price: 18000,
      rules: "",
      description: "",
    });
    setModalOpen(true);
  };

  const openEdit = (p: Property) => {
    setEditing(p);
    setError("");
    setForm({
      name: p.name,
      address: p.address,
      ward: p.ward,
      district: p.district,
      city: p.city,
      total_floors: p.total_floors,
      electricity_price: p.electricity_price,
      water_price: p.water_price,
      rules: p.rules,
      description: p.description,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = propertySchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dữ liệu chưa hợp lệ");
      return;
    }
    const d = parsed.data;
    if (editing) {
      await dbEngine.execute(
        `UPDATE properties
         SET name=?, address=?, ward=?, district=?, city=?, total_floors=?, electricity_price=?, water_price=?, rules=?, description=?
         WHERE id=?`,
        [
          d.name,
          d.address,
          d.ward,
          d.district,
          d.city,
          d.total_floors,
          d.electricity_price,
          d.water_price,
          d.rules,
          d.description,
          editing.id,
        ]
      );
    } else {
      const res = await dbEngine.execute(
        `INSERT INTO properties (owner_id, name, address, ward, district, city, total_floors, electricity_price, water_price, rules, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          session?.user.id ?? 2,
          d.name,
          d.address,
          d.ward,
          d.district,
          d.city,
          d.total_floors,
          d.electricity_price,
          d.water_price,
          d.rules,
          d.description,
        ]
      );
      for (let i = 1; i <= d.total_floors; i++) {
        await dbEngine.execute(
          `INSERT INTO floors (property_id, floor_number, name, description) VALUES (?, ?, ?, ?)`,
          [res.lastInsertId, i, `Tầng ${i} - ${d.name}`, "Tầng vận hành tiêu chuẩn"]
        );
      }
    }
    setModalOpen(false);
  };

  const handleDelete = async (p: Property) => {
    if (!window.confirm(`Xóa khu trọ "${p.name}"? Các phòng/tầng liên quan có thể bị ảnh hưởng.`)) {
      return;
    }
    try {
      await dbEngine.execute("DELETE FROM properties WHERE id = ?", [p.id]);
    } catch {
      alert("Không thể xóa khu trọ đang có phòng hoặc hợp đồng ràng buộc khóa ngoại.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
            Khu trọ & Tầng
          </h1>
          <p className="text-[13px] text-[#737373]">
            Quản lý danh mục cơ sở nhà trọ, cấu trúc tầng, đơn giá điện nước và nội quy.
          </p>
        </div>
        <button onClick={openCreate} className="urbn-btn-primary text-xs">
          <Plus className="w-4 h-4" /> Thêm khu trọ
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {properties.map((p) => {
          const cnt = roomCounts.get(p.id) ?? { total: 0, occupied: 0 };
          const propFloors = floors.filter((f) => f.property_id === p.id);
          return (
            <div key={p.id} className="urbn-card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-[5px] bg-[#F5F5F5] border border-[#EBEBEB] flex items-center justify-center">
                      <Building2 className="w-4 h-4 text-[#111111]" />
                    </div>
                    <div>
                      <h2 className="text-[16px] font-semibold text-[#111111]">{p.name}</h2>
                      <div className="text-[12px] text-[#737373]">
                        {p.address}, {p.ward ? `${p.ward}, ` : ""}
                        {p.district}, {p.city}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(p)}
                      className="p-1.5 rounded-[5px] text-[#737373] hover:text-[#111111] hover:bg-[#F5F5F5]"
                      aria-label="Sửa"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(p)}
                      className="p-1.5 rounded-[5px] text-[#737373] hover:text-[#DC2626] hover:bg-[#FEF2F2]"
                      aria-label="Xóa"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-[12px] text-[#525252] mt-3 leading-relaxed">{p.description}</p>

                <div className="grid grid-cols-4 gap-2 mt-4 pt-4 border-t border-[#F0F0F0] text-center">
                  <div className="bg-[#FAFAFA] rounded-[5px] p-2.5 border border-[#F0F0F0]">
                    <div className="text-[15px] font-semibold tabular-nums">{p.total_floors}</div>
                    <div className="text-[10px] text-[#8A8A8A]">Số tầng</div>
                  </div>
                  <div className="bg-[#FAFAFA] rounded-[5px] p-2.5 border border-[#F0F0F0]">
                    <div className="text-[15px] font-semibold tabular-nums">
                      {cnt.occupied}/{cnt.total}
                    </div>
                    <div className="text-[10px] text-[#8A8A8A]">Đang thuê</div>
                  </div>
                  <div className="bg-[#FAFAFA] rounded-[5px] p-2.5 border border-[#F0F0F0]">
                    <div className="text-[13px] font-semibold tabular-nums">
                      {formatVND(p.electricity_price)}
                    </div>
                    <div className="text-[10px] text-[#8A8A8A]">Điện/kWh</div>
                  </div>
                  <div className="bg-[#FAFAFA] rounded-[5px] p-2.5 border border-[#F0F0F0]">
                    <div className="text-[13px] font-semibold tabular-nums">
                      {formatVND(p.water_price)}
                    </div>
                    <div className="text-[10px] text-[#8A8A8A]">Nước/m³</div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="text-[11px] font-semibold text-[#737373] uppercase tracking-wider mb-2 flex items-center gap-1">
                    <Layers className="w-3 h-3" /> Danh sách tầng ({propFloors.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {propFloors.map((f) => (
                      <span
                        key={f.id}
                        className="px-2.5 py-1 rounded-[4px] bg-[#F7F7F7] border border-[#EBEBEB] text-[11px] font-medium text-[#111111]"
                      >
                        {f.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Chỉnh sửa khu trọ" : "Thêm khu trọ mới"}
        maxWidth="lg"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          {error && (
            <div className="p-3 rounded-[5px] bg-[#FEF2F2] text-xs text-[#DC2626]">{error}</div>
          )}
          <div>
            <label className="urbn-label">Tên khu trọ *</label>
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
              <label className="urbn-label">Địa chỉ *</label>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="urbn-input"
              />
            </div>
            <div>
              <label className="urbn-label">Phường / Xã</label>
              <input
                type="text"
                value={form.ward}
                onChange={(e) => setForm({ ...form, ward: e.target.value })}
                className="urbn-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="urbn-label">Quận / Huyện *</label>
              <input
                type="text"
                required
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="urbn-input"
              />
            </div>
            <div>
              <label className="urbn-label">Thành phố *</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="urbn-input"
              />
            </div>
            <div>
              <label className="urbn-label">Tổng số tầng *</label>
              <input
                type="number"
                min={1}
                value={form.total_floors}
                onChange={(e) => setForm({ ...form, total_floors: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Giá điện (VNĐ/kWh)</label>
              <input
                type="number"
                value={form.electricity_price}
                onChange={(e) => setForm({ ...form, electricity_price: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
            </div>
            <div>
              <label className="urbn-label">Giá nước (VNĐ/m³)</label>
              <input
                type="number"
                value={form.water_price}
                onChange={(e) => setForm({ ...form, water_price: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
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
          <div>
            <label className="urbn-label">Nội quy khu trọ</label>
            <textarea
              rows={3}
              value={form.rules}
              onChange={(e) => setForm({ ...form, rules: e.target.value })}
              className="urbn-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="urbn-btn-secondary">
              Hủy
            </button>
            <button type="submit" className="urbn-btn-primary">
              Lưu khu trọ
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
