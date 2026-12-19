"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus, Pencil, Trash2, ExternalLink, LayoutGrid, Layers, Search } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { Modal } from "@/components/Modal";
import { formatVND, getRoomImage, ROOM_STATUS_META } from "@/lib/utils";
import { roomSchema } from "@/lib/validation/schemas";
import type { Floor, Property, Room, RoomStatus } from "@/lib/types";

function RoomsManagementContent() {
  const { dbReady, session, refreshTick } = useApp();
  const searchParams = useSearchParams();
  const isManager = session?.user.role !== "TENANT";

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [propFilter, setPropFilter] = useState<number>(0);
  const [viewMode, setViewMode] = useState<"floorplan" | "grid">("floorplan");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Room | null>(null);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    property_id: 1,
    floor_id: 1,
    room_code: "",
    name: "",
    area_m2: 24,
    base_price: 3500000,
    max_occupants: 2,
    status: "AVAILABLE" as RoomStatus,
    amenities: "Máy lạnh, WiFi, Kệ bếp",
    description: "",
    is_public_listed: 1,
  });

  const { rooms, properties, floors } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady()) {
      return { rooms: [] as Room[], properties: [] as Property[], floors: [] as Floor[] };
    }
    const props = dbEngine.query<Property>("SELECT * FROM properties ORDER BY id ASC");
    const fls = dbEngine.query<Floor>("SELECT * FROM floors ORDER BY property_id, floor_number");
    const tenantWhere = !isManager ? "WHERE c.tenant_id = ?" : "";
    const params: (string | number)[] = !isManager ? [session?.tenant_id ?? -1] : [];
    const rms = dbEngine.query<Room>(
      `SELECT r.*, p.name AS property_name, p.district AS property_district,
              f.name AS floor_name, f.floor_number,
              t.full_name AS tenant_name, t.phone AS tenant_phone
       FROM rooms r
       JOIN properties p ON r.property_id = p.id
       JOIN floors f ON r.floor_id = f.id
       LEFT JOIN contracts c ON c.room_id = r.id AND c.status = 'ACTIVE'
       LEFT JOIN tenants t ON c.tenant_id = t.id
       ${tenantWhere}
       ORDER BY r.property_id, f.floor_number, r.room_code`,
      params
    );
    return { rooms: rms, properties: props, floors: fls };
  }, [dbReady, refreshTick, isManager, session?.tenant_id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rooms.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (propFilter !== 0 && r.property_id !== propFilter) return false;
      if (
        q &&
        !`${r.room_code} ${r.name} ${r.property_name} ${r.tenant_name ?? ""}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rooms, statusFilter, propFilter, query]);

  const openCreate = () => {
    setEditing(null);
    setError("");
    const firstProp = properties[0]?.id ?? 1;
    const firstFloor = floors.find((f) => f.property_id === firstProp)?.id ?? 1;
    setForm({
      property_id: firstProp,
      floor_id: firstFloor,
      room_code: "",
      name: "",
      area_m2: 24,
      base_price: 3500000,
      max_occupants: 2,
      status: "AVAILABLE",
      amenities: "Máy lạnh, WiFi tốc độ cao, Kệ bếp",
      description: "",
      is_public_listed: 1,
    });
    setModalOpen(true);
  };

  const openEdit = (r: Room) => {
    setEditing(r);
    setError("");
    setForm({
      property_id: r.property_id,
      floor_id: r.floor_id,
      room_code: r.room_code,
      name: r.name,
      area_m2: r.area_m2,
      base_price: r.base_price,
      max_occupants: r.max_occupants,
      status: r.status,
      amenities: r.amenities,
      description: r.description,
      is_public_listed: r.is_public_listed,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = roomSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ");
      return;
    }
    const d = parsed.data;
    try {
      if (editing) {
        await dbEngine.execute(
          `UPDATE rooms
           SET property_id=?, floor_id=?, room_code=?, name=?, area_m2=?, base_price=?, max_occupants=?, status=?, amenities=?, description=?, is_public_listed=?
           WHERE id=?`,
          [
            d.property_id,
            d.floor_id,
            d.room_code.toUpperCase(),
            d.name,
            d.area_m2,
            d.base_price,
            d.max_occupants,
            d.status,
            d.amenities,
            d.description,
            d.is_public_listed,
            editing.id,
          ]
        );
      } else {
        await dbEngine.execute(
          `INSERT INTO rooms (property_id, floor_id, room_code, name, area_m2, base_price, max_occupants, status, amenities, description, is_public_listed, image_url)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '')`,
          [
            d.property_id,
            d.floor_id,
            d.room_code.toUpperCase(),
            d.name,
            d.area_m2,
            d.base_price,
            d.max_occupants,
            d.status,
            d.amenities,
            d.description,
            d.is_public_listed,
          ]
        );
      }
      setModalOpen(false);
    } catch {
      setError("Mã phòng đã tồn tại trong khu trọ này.");
    }
  };

  const handleDelete = async (r: Room) => {
    if (!window.confirm(`Xóa phòng ${r.room_code}?`)) return;
    try {
      await dbEngine.execute("DELETE FROM rooms WHERE id = ?", [r.id]);
    } catch {
      alert("Không thể xóa phòng đang có hợp đồng hoặc hóa đơn liên kết.");
    }
  };

  const availableFloorsForForm = floors.filter((f) => f.property_id === Number(form.property_id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
            Phòng & Sơ đồ tầng
          </h1>
          <p className="text-[13px] text-[#737373]">
            Theo dõi trạng thái trực quan từng tầng, quản lý thông số và niêm yết phòng trống.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex border border-[#EBEBEB] rounded-[6px] p-0.5 bg-white">
            <button
              onClick={() => setViewMode("floorplan")}
              className={`px-3 py-1.5 rounded-[4px] text-xs font-medium inline-flex items-center gap-1.5 ${
                viewMode === "floorplan" ? "bg-[#111111] text-white" : "text-[#737373]"
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Sơ đồ tầng
            </button>
            <button
              onClick={() => setViewMode("grid")}
              className={`px-3 py-1.5 rounded-[4px] text-xs font-medium inline-flex items-center gap-1.5 ${
                viewMode === "grid" ? "bg-[#111111] text-white" : "text-[#737373]"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Thẻ ảnh
            </button>
          </div>
          {isManager && (
            <button onClick={openCreate} className="urbn-btn-primary text-xs">
              <Plus className="w-4 h-4" /> Thêm phòng
            </button>
          )}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-[#EBEBEB]">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-[#8A8A8A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm mã phòng, tên khách..."
            className="urbn-input pl-8 py-1.5 text-xs"
          />
        </div>
        <select
          value={propFilter}
          onChange={(e) => setPropFilter(Number(e.target.value))}
          className="urbn-input w-auto py-1.5 text-xs"
        >
          <option value={0}>Tất cả khu trọ</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-1.5">
          {["ALL", "AVAILABLE", "OCCUPIED", "MAINTENANCE", "RESERVED"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1.5 rounded-[5px] text-xs font-medium transition-colors ${
                statusFilter === st
                  ? "bg-[#111111] text-white"
                  : "bg-[#F7F7F7] text-[#525252] hover:bg-[#EBEBEB]"
              }`}
            >
              {st === "ALL" ? "Tất cả" : ROOM_STATUS_META[st].label}
            </button>
          ))}
        </div>
      </div>

      {/* Floor Plan Matrix View */}
      {viewMode === "floorplan" ? (
        <div className="space-y-6">
          {floors
            .filter((f) => propFilter === 0 || f.property_id === propFilter)
            .map((floor) => {
              const floorRooms = filtered.filter((r) => r.floor_id === floor.id);
              if (floorRooms.length === 0) return null;
              return (
                <div key={floor.id} className="urbn-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-[14px] font-semibold text-[#111111]">{floor.name}</h3>
                      <p className="text-[11px] text-[#8A8A8A]">{floor.description}</p>
                    </div>
                    <span className="text-[11px] text-[#737373] tabular-nums">
                      {floorRooms.length} phòng
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {floorRooms.map((r) => {
                      const st = ROOM_STATUS_META[r.status] ?? ROOM_STATUS_META.AVAILABLE;
                      return (
                        <div
                          key={r.id}
                          className="border border-[#EBEBEB] rounded-[6px] p-4 bg-white hover:border-[#111111] transition-colors flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-[16px] font-bold text-[#111111]">
                                {r.room_code}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[10px] font-medium border ${st.bg} ${st.color} ${st.border}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                                {st.label}
                              </span>
                            </div>
                            <div className="text-[13px] font-semibold text-[#111111] tabular-nums mt-2">
                              {formatVND(r.base_price)}
                              <span className="text-[11px] font-normal text-[#737373]">/tháng</span>
                            </div>
                            <div className="text-[11px] text-[#737373] mt-0.5">
                              {r.area_m2} m² · Tối đa {r.max_occupants} người
                            </div>
                            <div className="text-[11px] text-[#525252] mt-2 truncate">
                              {r.tenant_name ? `Khách: ${r.tenant_name}` : "Chưa có khách thuê"}
                            </div>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-[#F5F5F5] flex items-center justify-between text-[11px]">
                            <Link
                              href={`/rooms/${r.id}`}
                              className="inline-flex items-center gap-1 text-[#525252] hover:text-[#111111]"
                            >
                              <ExternalLink className="w-3 h-3" /> Xem tin
                            </Link>
                            {isManager && (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => openEdit(r)}
                                  className="p-1 text-[#737373] hover:text-[#111111]"
                                  aria-label="Sửa phòng"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDelete(r)}
                                  className="p-1 text-[#737373] hover:text-[#DC2626]"
                                  aria-label="Xóa phòng"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((r) => {
            const st = ROOM_STATUS_META[r.status] ?? ROOM_STATUS_META.AVAILABLE;
            return (
              <div key={r.id} className="group">
                <div className="relative aspect-[16/10] rounded-[6px] overflow-hidden bg-[#F5F5F5]">
                  <img
                    src={getRoomImage(r.id, r.image_url)}
                    alt={r.name}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-[4px] bg-white/95 text-[11px] font-medium text-[#111111] inline-flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                    {st.label}
                  </span>
                </div>
                <div className="pt-2.5 flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[16px] font-semibold text-[#111111] tabular-nums">
                      {formatVND(r.base_price)} · {r.room_code}
                    </div>
                    <div className="text-[12px] text-[#737373]">
                      {r.area_m2} m² · {r.floor_name} · {r.tenant_name ?? "Phòng trống"}
                    </div>
                  </div>
                  {isManager && (
                    <button
                      onClick={() => openEdit(r)}
                      className="p-1.5 text-[#737373] hover:text-[#111111]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Chỉnh sửa phòng ${editing.room_code}` : "Thêm phòng mới"}
        maxWidth="lg"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          {error && (
            <div className="p-3 rounded-[5px] bg-[#FEF2F2] text-xs text-[#DC2626]">{error}</div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Khu trọ</label>
              <select
                value={form.property_id}
                onChange={(e) => {
                  const pid = Number(e.target.value);
                  const fl = floors.find((f) => f.property_id === pid)?.id ?? 1;
                  setForm({ ...form, property_id: pid, floor_id: fl });
                }}
                className="urbn-input"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="urbn-label">Tầng</label>
              <select
                value={form.floor_id}
                onChange={(e) => setForm({ ...form, floor_id: Number(e.target.value) })}
                className="urbn-input"
              >
                {availableFloorsForForm.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Mã phòng *</label>
              <input
                type="text"
                required
                value={form.room_code}
                onChange={(e) => setForm({ ...form, room_code: e.target.value })}
                placeholder="A401"
                className="urbn-input uppercase"
              />
            </div>
            <div>
              <label className="urbn-label">Tên phòng *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Studio A401 - Ban công"
                className="urbn-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="urbn-label">Giá thuê (VNĐ) *</label>
              <input
                type="number"
                required
                value={form.base_price}
                onChange={(e) => setForm({ ...form, base_price: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
            </div>
            <div>
              <label className="urbn-label">Diện tích (m²) *</label>
              <input
                type="number"
                required
                value={form.area_m2}
                onChange={(e) => setForm({ ...form, area_m2: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
            </div>
            <div>
              <label className="urbn-label">Số người tối đa</label>
              <input
                type="number"
                min={1}
                max={10}
                value={form.max_occupants}
                onChange={(e) => setForm({ ...form, max_occupants: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Trạng thái</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as RoomStatus })}
                className="urbn-input"
              >
                <option value="AVAILABLE">Còn trống</option>
                <option value="OCCUPIED">Đang thuê</option>
                <option value="MAINTENANCE">Bảo trì</option>
                <option value="RESERVED">Đã đặt cọc</option>
              </select>
            </div>
            <div>
              <label className="urbn-label">Hiển thị công khai</label>
              <select
                value={form.is_public_listed}
                onChange={(e) => setForm({ ...form, is_public_listed: Number(e.target.value) })}
                className="urbn-input"
              >
                <option value={1}>Hiển thị trên Trang tìm phòng</option>
                <option value={0}>Chỉ quản lý nội bộ</option>
              </select>
            </div>
          </div>

          <div>
            <label className="urbn-label">Tiện ích (ngăn cách bởi dấu phẩy)</label>
            <input
              type="text"
              value={form.amenities}
              onChange={(e) => setForm({ ...form, amenities: e.target.value })}
              className="urbn-input"
            />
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
              Lưu thông tin phòng
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function DashboardRoomsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-xs text-[#737373]">Đang tải...</div>}>
      <RoomsManagementContent />
    </Suspense>
  );
}
