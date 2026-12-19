"use client";

import React, { useMemo, useState } from "react";
import { Plus, Download } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { Modal } from "@/components/Modal";
import { exportRowsToExcel } from "@/lib/export/exporters";
import { formatDateVN, formatVND, getTodayISO } from "@/lib/utils";
import { transactionSchema } from "@/lib/validation/schemas";
import type { Property, Transaction } from "@/lib/types";

export default function FinancePage() {
  const { dbReady, session, refreshTick } = useApp();
  const [typeFilter, setTypeFilter] = useState<"ALL" | "INCOME" | "EXPENSE">("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    property_id: 1,
    type: "EXPENSE" as "INCOME" | "EXPENSE",
    category: "Bảo trì & Vận hành",
    amount: 500000,
    transaction_date: getTodayISO(),
    description: "",
  });

  const { transactions, properties, summary } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady()) {
      return {
        transactions: [] as Transaction[],
        properties: [] as Property[],
        summary: { income: 0, expense: 0, profit: 0 },
      };
    }
    const props = dbEngine.query<Property>("SELECT * FROM properties ORDER BY id");
    const list = dbEngine.query<Transaction>(`
      SELECT t.*, p.name AS property_name
      FROM transactions t JOIN properties p ON t.property_id = p.id
      ORDER BY t.transaction_date DESC, t.id DESC
    `);
    const income = list
      .filter((t) => t.type === "INCOME")
      .reduce((s, t) => s + Number(t.amount), 0);
    const expense = list
      .filter((t) => t.type === "EXPENSE")
      .reduce((s, t) => s + Number(t.amount), 0);
    return {
      transactions: list,
      properties: props,
      summary: { income, expense, profit: income - expense },
    };
  }, [dbReady, refreshTick]);

  const filtered = transactions.filter((t) => typeFilter === "ALL" || t.type === typeFilter);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = transactionSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ");
      return;
    }
    const d = parsed.data;
    await dbEngine.execute(
      `INSERT INTO transactions (property_id, type, category, amount, transaction_date, description, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        d.property_id,
        d.type,
        d.category,
        d.amount,
        d.transaction_date,
        d.description,
        session?.user.id ?? 2,
      ]
    );
    setModalOpen(false);
  };

  const handleExport = () => {
    exportRowsToExcel(
      [
        {
          name: "SoQuyThuChi",
          rows: filtered.map((t) => ({
            Ngay: t.transaction_date,
            Loai: t.type === "INCOME" ? "Thu" : "Chi",
            KhuTro: t.property_name,
            HangMuc: t.category,
            SoTien: t.amount,
            MoTa: t.description,
          })),
        },
      ],
      "TroSmart_So_Quy_Thu_Chi.xlsx"
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
            Sổ quỹ Thu - Chi
          </h1>
          <p className="text-[13px] text-[#737373]">
            Quản lý dòng tiền thực tế 6 tháng, chi phí vận hành và xuất báo cáo Excel.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleExport} className="urbn-btn-secondary text-xs">
            <Download className="w-3.5 h-3.5" /> Xuất Excel
          </button>
          <button onClick={() => setModalOpen(true)} className="urbn-btn-primary text-xs">
            <Plus className="w-4 h-4" /> Ghi phiếu thu/chi
          </button>
        </div>
      </div>

      <div className="bg-[#F7F7F7] p-3 rounded-[6px] grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4">
          <div className="text-[12px] text-[#737373]">Tổng thu (6 tháng)</div>
          <div className="text-[24px] font-semibold text-[#111111] tabular-nums mt-1">
            {formatVND(summary.income)}
          </div>
        </div>
        <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4">
          <div className="text-[12px] text-[#737373]">Tổng chi vận hành</div>
          <div className="text-[24px] font-semibold text-[#111111] tabular-nums mt-1">
            {formatVND(summary.expense)}
          </div>
        </div>
        <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4">
          <div className="text-[12px] text-[#737373]">Lợi nhuận ròng</div>
          <div className="text-[24px] font-semibold text-[#16A34A] tabular-nums mt-1">
            {formatVND(summary.profit)}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        {[
          { id: "ALL", label: "Tất cả" },
          { id: "INCOME", label: "Khoản thu" },
          { id: "EXPENSE", label: "Khoản chi" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTypeFilter(t.id as "ALL" | "INCOME" | "EXPENSE")}
            className={`px-3 py-1.5 rounded-[5px] text-xs font-medium ${
              typeFilter === t.id
                ? "bg-[#111111] text-white"
                : "bg-[#F7F7F7] text-[#525252] hover:bg-[#EBEBEB]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="urbn-card overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#EBEBEB] text-[11px] text-[#737373] uppercase tracking-wider bg-[#FAFAFA]">
              <th className="py-3 px-4 font-semibold">Ngày</th>
              <th className="py-3 px-4 font-semibold">Hạng mục & Khu trọ</th>
              <th className="py-3 px-4 font-semibold">Mô tả</th>
              <th className="py-3 px-4 font-semibold text-right">Số tiền</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0F0]">
            {filtered.map((t) => (
              <tr key={t.id} className="hover:bg-[#FAFAFA]">
                <td className="py-3 px-4 text-[#525252] tabular-nums">
                  {formatDateVN(t.transaction_date)}
                </td>
                <td className="py-3 px-4">
                  <div className="font-semibold text-[#111111]">{t.category}</div>
                  <div className="text-[11px] text-[#737373]">{t.property_name}</div>
                </td>
                <td className="py-3 px-4 text-[#525252]">{t.description}</td>
                <td
                  className={`py-3 px-4 text-right font-semibold tabular-nums ${
                    t.type === "INCOME" ? "text-[#16A34A]" : "text-[#111111]"
                  }`}
                >
                  {t.type === "INCOME" ? "+" : "-"}
                  {formatVND(t.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Ghi phiếu Thu / Chi" maxWidth="md">
        <form onSubmit={handleSave} className="space-y-3.5">
          {error && (
            <div className="p-3 rounded-[5px] bg-[#FEF2F2] text-xs text-[#DC2626]">{error}</div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Loại giao dịch</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as "INCOME" | "EXPENSE" })}
                className="urbn-input"
              >
                <option value="EXPENSE">Phiếu chi</option>
                <option value="INCOME">Phiếu thu</option>
              </select>
            </div>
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
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Hạng mục *</label>
              <input
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="urbn-input"
              />
            </div>
            <div>
              <label className="urbn-label">Số tiền (VNĐ) *</label>
              <input
                type="number"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                className="urbn-input tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="urbn-label">Ngày ghi nhận</label>
            <input
              type="date"
              value={form.transaction_date}
              onChange={(e) => setForm({ ...form, transaction_date: e.target.value })}
              className="urbn-input"
            />
          </div>
          <div>
            <label className="urbn-label">Diễn giải *</label>
            <textarea
              rows={2}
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
              Lưu giao dịch
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
