"use client";

import React, { useMemo, useState } from "react";
import { Plus, ScanLine, AlertTriangle, Sparkles, Upload } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { detectUtilityAnomalies } from "@/lib/ai/analytics";
import { generateSampleMeterImage, recognizeMeterFromImage } from "@/lib/ai/ocr";
import { Modal } from "@/components/Modal";
import { formatVND } from "@/lib/utils";
import { meterReadingSchema } from "@/lib/validation/schemas";
import type { MeterReading, Room } from "@/lib/types";

export default function UtilitiesPage() {
  const { dbReady, session, refreshTick } = useApp();
  const isManager = session?.user.role !== "TENANT";

  const [monthFilter, setMonthFilter] = useState("2026-12");
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [ocrStatus, setOcrStatus] = useState("");
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrPreview, setOcrPreview] = useState<string | null>(null);

  const [form, setForm] = useState({
    room_id: 1,
    billing_month: "2026-12",
    elec_old: 1322,
    elec_new: 1450,
    elec_price: 3500,
    water_old: 68,
    water_new: 77,
    water_price: 18000,
    note: "",
    ocr_image_name: "",
    ocr_confidence: 0,
  });

  const { readings, rooms, anomalies } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady() || !session) {
      return {
        readings: [] as MeterReading[],
        rooms: [] as Room[],
        anomalies: [],
      };
    }
    const tenantFilter =
      session.user.role === "TENANT"
        ? "AND m.room_id IN (SELECT room_id FROM contracts WHERE tenant_id = ? AND status = 'ACTIVE')"
        : "";
    const params: (string | number)[] =
      session.user.role === "TENANT" ? [monthFilter, session.tenant_id ?? -1] : [monthFilter];

    const list = dbEngine.query<MeterReading>(
      `SELECT m.*, r.room_code, p.name AS property_name
       FROM meter_readings m
       JOIN rooms r ON m.room_id = r.id
       JOIN properties p ON r.property_id = p.id
       WHERE m.billing_month = ? ${tenantFilter}
       ORDER BY r.room_code ASC`,
      params
    );
    const rms = dbEngine.query<Room>(
      `SELECT r.*, p.electricity_price, p.water_price FROM rooms r JOIN properties p ON r.property_id = p.id WHERE r.status = 'OCCUPIED' ORDER BY r.room_code`
    );
    const alerts = isManager ? detectUtilityAnomalies(30) : [];
    return { readings: list, rooms: rms, anomalies: alerts };
  }, [dbReady, session, monthFilter, refreshTick, isManager]);

  const handleOcrFile = async (file: File) => {
    setOcrBusy(true);
    setOcrStatus("Đang nhận diện chữ số công tơ bằng Tesseract.js...");
    setOcrPreview(URL.createObjectURL(file));
    try {
      const res = await recognizeMeterFromImage(file, (pct) =>
        setOcrStatus(`AI OCR đang quét ảnh công tơ (${pct}%)...`)
      );
      if (res.detectedNumber !== null) {
        setForm((prev) => ({
          ...prev,
          elec_new: res.detectedNumber!,
          ocr_image_name: file.name,
          ocr_confidence: res.confidence,
          note: `AI OCR đọc được ${res.detectedNumber} kWh (độ tin cậy ${res.confidence}%)`,
        }));
        setOcrStatus(`Đã nhận diện: ${res.detectedNumber} kWh (độ tin cậy ${res.confidence}%)`);
      } else {
        setOcrStatus("Không đọc được dãy số rõ nét. Vui lòng nhập thủ công hoặc thử ảnh rõ hơn.");
      }
    } catch {
      setOcrStatus("Lỗi xử lý OCR. Vui lòng thử lại.");
    } finally {
      setOcrBusy(false);
    }
  };

  const handleTestSampleOcr = async () => {
    const sampleVal = form.elec_old + 128;
    const file = await generateSampleMeterImage(sampleVal, "kWh");
    await handleOcrFile(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = meterReadingSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dữ liệu chưa hợp lệ");
      return;
    }
    const d = parsed.data;
    const elecUsage = d.elec_new - d.elec_old;
    const waterUsage = d.water_new - d.water_old;
    await dbEngine.execute(
      `INSERT INTO meter_readings
        (room_id, billing_month, elec_old, elec_new, elec_usage, elec_price, water_old, water_new, water_usage, water_price, ocr_image_name, ocr_confidence, recorded_by, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(room_id, billing_month) DO UPDATE SET
        elec_old=excluded.elec_old, elec_new=excluded.elec_new, elec_usage=excluded.elec_usage,
        water_old=excluded.water_old, water_new=excluded.water_new, water_usage=excluded.water_usage,
        ocr_image_name=excluded.ocr_image_name, ocr_confidence=excluded.ocr_confidence, note=excluded.note`,
      [
        d.room_id,
        d.billing_month,
        d.elec_old,
        d.elec_new,
        elecUsage,
        d.elec_price,
        d.water_old,
        d.water_new,
        waterUsage,
        d.water_price,
        form.ocr_image_name,
        form.ocr_confidence,
        session?.user.id ?? 2,
        d.note,
      ]
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
            Điện nước & AI OCR
          </h1>
          <p className="text-[13px] text-[#737373]">
            Chốt chỉ số công tơ bằng nhận diện ảnh Tesseract.js và tự động phát hiện bất thường &gt;30%.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="urbn-input w-auto py-1.5 text-xs"
          >
            <option value="2026-12">Tháng 12/2026</option>
            <option value="2026-11">Tháng 11/2026</option>
            <option value="2026-10">Tháng 10/2026</option>
          </select>
          {isManager && (
            <button
              onClick={() => {
                setOcrStatus("");
                setOcrPreview(null);
                setError("");
                setModalOpen(true);
              }}
              className="urbn-btn-primary text-xs"
            >
              <Plus className="w-4 h-4" /> Ghi chỉ số / OCR
            </button>
          )}
        </div>
      </div>

      {/* AI Anomaly Detection Strip */}
      {anomalies.length > 0 && (
        <div className="border border-[#FEE2E2] bg-[#FEF2F2]/60 rounded-[6px] p-4">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#111111] mb-2.5">
            <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
            <span>AI Anomaly Detection — Phát hiện {anomalies.length} phòng tăng đột biến (&ge;30% MoM)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {anomalies.map((a) => (
              <div
                key={`${a.room_id}-${a.metric}`}
                className="bg-white border border-[#EBEBEB] rounded-[5px] p-3 text-[12px]"
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>
                    Phòng {a.room_code} · {a.metric === "ELECTRIC" ? "Điện" : "Nước"}
                  </span>
                  <span className="text-[#DC2626] tabular-nums">+{a.increase_pct}%</span>
                </div>
                <p className="text-[11px] text-[#737373] mt-1">{a.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="urbn-card overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#EBEBEB] text-[11px] text-[#737373] uppercase tracking-wider bg-[#FAFAFA]">
              <th className="py-3 px-4 font-semibold">Phòng / Khu trọ</th>
              <th className="py-3 px-4 font-semibold">Chỉ số Điện (kWh)</th>
              <th className="py-3 px-4 font-semibold text-right">Tiền điện</th>
              <th className="py-3 px-4 font-semibold">Chỉ số Nước (m³)</th>
              <th className="py-3 px-4 font-semibold text-right">Tiền nước</th>
              <th className="py-3 px-4 font-semibold">Ghi chú / OCR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0F0]">
            {readings.map((m) => (
              <tr key={m.id} className="hover:bg-[#FAFAFA]">
                <td className="py-3 px-4">
                  <div className="font-semibold text-[#111111]">{m.room_code}</div>
                  <div className="text-[11px] text-[#737373]">{m.property_name}</div>
                </td>
                <td className="py-3 px-4 tabular-nums">
                  {m.elec_old} → <strong>{m.elec_new}</strong>{" "}
                  <span className="text-[11px] text-[#737373]">({m.elec_usage} kWh)</span>
                </td>
                <td className="py-3 px-4 text-right font-medium tabular-nums">
                  {formatVND(m.elec_usage * m.elec_price)}
                </td>
                <td className="py-3 px-4 tabular-nums">
                  {m.water_old} → <strong>{m.water_new}</strong>{" "}
                  <span className="text-[11px] text-[#737373]">({m.water_usage} m³)</span>
                </td>
                <td className="py-3 px-4 text-right font-medium tabular-nums">
                  {formatVND(m.water_usage * m.water_price)}
                </td>
                <td className="py-3 px-4 text-[12px] text-[#525252] max-w-xs truncate">
                  {m.note || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Ghi chỉ số Điện Nước & AI OCR"
        subtitle="Tải ảnh công tơ hoặc tạo ảnh mẫu để chạy Tesseract.js OCR trực tiếp trên trình duyệt"
        maxWidth="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="p-3 rounded-[5px] bg-[#FEF2F2] text-xs text-[#DC2626]">{error}</div>
          )}

          {/* AI OCR Box */}
          <div className="p-4 rounded-[6px] bg-[#FAFAFA] border border-[#EBEBEB] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[13px] font-semibold text-[#111111] inline-flex items-center gap-1.5">
                <ScanLine className="w-4 h-4" /> Quét số công tơ bằng AI OCR
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={ocrBusy}
                  onClick={handleTestSampleOcr}
                  className="urbn-btn-secondary text-[11px] py-1.5 px-2.5"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Tạo ảnh mẫu & Quét OCR
                </button>
                <label className="urbn-btn-primary text-[11px] py-1.5 px-2.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Tải ảnh lên
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleOcrFile(f);
                    }}
                  />
                </label>
              </div>
            </div>
            {ocrPreview && (
              <img
                src={ocrPreview}
                alt="Meter preview"
                className="h-24 rounded-[4px] border border-[#EBEBEB] bg-white object-contain"
              />
            )}
            {ocrStatus && <div className="text-[12px] text-[#16A34A] font-medium">{ocrStatus}</div>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Chọn phòng</label>
              <select
                value={form.room_id}
                onChange={(e) => {
                  const rid = Number(e.target.value);
                  const rm = rooms.find((r) => r.id === rid);
                  setForm({
                    ...form,
                    room_id: rid,
                    elec_price: rm?.electricity_price ?? 3500,
                    water_price: rm?.water_price ?? 18000,
                  });
                }}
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
              <label className="urbn-label">Kỳ thanh toán</label>
              <input
                type="month"
                value={form.billing_month}
                onChange={(e) => setForm({ ...form, billing_month: e.target.value })}
                className="urbn-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Điện cũ (kWh)</label>
              <input
                type="number"
                value={form.elec_old}
                onChange={(e) => setForm({ ...form, elec_old: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
            </div>
            <div>
              <label className="urbn-label">Điện mới (kWh)</label>
              <input
                type="number"
                value={form.elec_new}
                onChange={(e) => setForm({ ...form, elec_new: Number(e.target.value) })}
                className="urbn-input tabular-nums font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Nước cũ (m³)</label>
              <input
                type="number"
                value={form.water_old}
                onChange={(e) => setForm({ ...form, water_old: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
            </div>
            <div>
              <label className="urbn-label">Nước mới (m³)</label>
              <input
                type="number"
                value={form.water_new}
                onChange={(e) => setForm({ ...form, water_new: Number(e.target.value) })}
                className="urbn-input tabular-nums font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="urbn-label">Ghi chú</label>
            <input
              type="text"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              className="urbn-input"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="urbn-btn-secondary">
              Hủy
            </button>
            <button type="submit" className="urbn-btn-primary">
              Lưu chỉ số
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
