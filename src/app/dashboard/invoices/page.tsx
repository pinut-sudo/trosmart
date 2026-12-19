"use client";

import React, { useMemo, useState } from "react";
import { FileDown, Printer, Eye, Sparkles } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { Modal } from "@/components/Modal";
import { exportInvoiceToPdf } from "@/lib/export/exporters";
import { formatDateVN, formatVND, INVOICE_STATUS_META } from "@/lib/utils";
import type { Invoice } from "@/lib/types";

export default function InvoicesPage() {
  const { dbReady, session, refreshTick } = useApp();
  const isManager = session?.user.role !== "TENANT";

  const [monthFilter, setMonthFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [notice, setNotice] = useState("");

  const invoices = useMemo(() => {
    if (!dbReady || !dbEngine.isReady() || !session) return [] as Invoice[];
    const where: string[] = [];
    const params: (string | number)[] = [];
    if (session.user.role === "TENANT") {
      where.push("i.tenant_id = ?");
      params.push(session.tenant_id ?? -1);
    }
    if (monthFilter !== "ALL") {
      where.push("i.billing_month = ?");
      params.push(monthFilter);
    }
    if (statusFilter !== "ALL") {
      where.push("i.status = ?");
      params.push(statusFilter);
    }
    const clause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
    return dbEngine.query<Invoice>(
      `SELECT i.*, r.room_code, p.name AS property_name, t.full_name AS tenant_name, t.phone AS tenant_phone
       FROM invoices i
       JOIN rooms r ON i.room_id = r.id
       JOIN properties p ON r.property_id = p.id
       JOIN tenants t ON i.tenant_id = t.id
       ${clause}
       ORDER BY i.billing_month DESC, r.room_code ASC`,
      params
    );
  }, [dbReady, session, monthFilter, statusFilter, refreshTick]);

  const handleAutoGenerate = async () => {
    const targetMonth = "2027-01";
    const activeContracts = dbEngine.query<{
      id: number;
      room_id: number;
      tenant_id: number;
      monthly_rent: number;
      room_code: string;
    }>(
      `SELECT c.id, c.room_id, c.tenant_id, c.monthly_rent, r.room_code
       FROM contracts c JOIN rooms r ON c.room_id = r.id
       WHERE c.status = 'ACTIVE'`
    );

    let created = 0;
    for (const c of activeContracts) {
      const exists = dbEngine.queryOne<{ id: number }>(
        "SELECT id FROM invoices WHERE contract_id = ? AND billing_month = ?",
        [c.id, targetMonth]
      );
      if (exists) continue;
      const elecFee = 420000;
      const waterFee = 162000;
      const svcFee = 270000;
      const total = c.monthly_rent + elecFee + waterFee + svcFee;
      const code = `INV-202701-${c.room_code}`;
      await dbEngine.execute(
        `INSERT INTO invoices (invoice_code, contract_id, room_id, tenant_id, billing_month, room_fee, elec_fee, water_fee, service_fee, other_fee, discount, total_amount, paid_amount, debt_amount, due_date, status, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 0, ?, '2027-01-10', 'UNPAID', 'Phát hành tự động kỳ 01/2027')`,
        [code, c.id, c.room_id, c.tenant_id, targetMonth, c.monthly_rent, elecFee, waterFee, svcFee, total, total]
      );
      created++;
    }
    setNotice(
      created > 0
        ? `Đã phát hành tự động ${created} hóa đơn kỳ ${targetMonth}.`
        : `Tất cả hóa đơn kỳ ${targetMonth} đã tồn tại.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
            Quản lý Hóa đơn
          </h1>
          <p className="text-[13px] text-[#737373]">
            Theo dõi hóa đơn hàng tháng, phát hành tự động và xuất phiếu thu định dạng PDF.
          </p>
        </div>
        {isManager && (
          <button onClick={handleAutoGenerate} className="urbn-btn-primary text-xs">
            <Sparkles className="w-3.5 h-3.5" /> Phát hành kỳ 01/2027
          </button>
        )}
      </div>

      {notice && (
        <div className="p-3 rounded-[5px] bg-[#F0FDF4] border border-[#DCFCE7] text-xs text-[#16A34A]">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="urbn-input w-auto py-1.5 text-xs"
        >
          <option value="ALL">Tất cả các kỳ</option>
          <option value="2027-01">01/2027</option>
          <option value="2026-12">12/2026</option>
          <option value="2026-11">11/2026</option>
        </select>
        {["ALL", "PAID", "PARTIAL", "UNPAID", "OVERDUE"].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-2.5 py-1.5 rounded-[5px] text-xs font-medium ${
              statusFilter === st
                ? "bg-[#111111] text-white"
                : "bg-[#F7F7F7] text-[#525252] hover:bg-[#EBEBEB]"
            }`}
          >
            {st === "ALL" ? "Tất cả" : INVOICE_STATUS_META[st].label}
          </button>
        ))}
      </div>

      <div className="urbn-card overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#EBEBEB] text-[11px] text-[#737373] uppercase tracking-wider bg-[#FAFAFA]">
              <th className="py-3 px-4 font-semibold">Mã HĐ / Kỳ</th>
              <th className="py-3 px-4 font-semibold">Phòng & Khách</th>
              <th className="py-3 px-4 font-semibold text-right">Tổng tiền</th>
              <th className="py-3 px-4 font-semibold text-right">Còn nợ</th>
              <th className="py-3 px-4 font-semibold">Trạng thái</th>
              <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0F0]">
            {invoices.map((inv) => {
              const meta = INVOICE_STATUS_META[inv.status] ?? INVOICE_STATUS_META.UNPAID;
              return (
                <tr key={inv.id} className="hover:bg-[#FAFAFA]">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#111111]">{inv.invoice_code}</div>
                    <div className="text-[11px] text-[#737373]">
                      Kỳ {inv.billing_month} · Hạn {formatDateVN(inv.due_date)}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#111111]">
                      Phòng {inv.room_code} · {inv.tenant_name}
                    </div>
                    <div className="text-[11px] text-[#737373]">{inv.property_name}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-semibold tabular-nums">
                    {formatVND(inv.total_amount)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    <span className={inv.debt_amount > 0 ? "text-[#DC2626] font-semibold" : "text-[#8A8A8A]"}>
                      {formatVND(inv.debt_amount)}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-block px-2 py-0.5 rounded-[4px] text-[11px] font-medium ${meta.badge}`}>
                      {meta.label}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => setSelected(inv)}
                        className="p-1.5 text-[#737373] hover:text-[#111111]"
                        title="Xem chi tiết"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => exportInvoiceToPdf(inv)}
                        className="p-1.5 text-[#737373] hover:text-[#111111]"
                        title="Xuất PDF"
                      >
                        <FileDown className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Chi tiết hóa đơn ${selected.invoice_code}` : ""}
        subtitle={selected ? `Phòng ${selected.room_code} · ${selected.tenant_name}` : ""}
        maxWidth="md"
        printable
      >
        {selected && (
          <div className="space-y-4 text-[13px]">
            <div className="border border-[#EBEBEB] rounded-[6px] p-4 space-y-2 bg-[#FAFAFA]">
              <div className="flex justify-between">
                <span className="text-[#737373]">Tiền phòng</span>
                <span className="font-medium tabular-nums">{formatVND(selected.room_fee)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#737373]">Tiền điện</span>
                <span className="font-medium tabular-nums">{formatVND(selected.elec_fee)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#737373]">Tiền nước</span>
                <span className="font-medium tabular-nums">{formatVND(selected.water_fee)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#737373]">Phí dịch vụ</span>
                <span className="font-medium tabular-nums">{formatVND(selected.service_fee)}</span>
              </div>
              <div className="pt-2 border-t border-[#E5E5E5] flex justify-between text-[15px] font-semibold">
                <span>Tổng cộng</span>
                <span className="tabular-nums">{formatVND(selected.total_amount)}</span>
              </div>
              <div className="flex justify-between text-[#16A34A]">
                <span>Đã thanh toán</span>
                <span className="tabular-nums">{formatVND(selected.paid_amount)}</span>
              </div>
              <div className="flex justify-between text-[#DC2626] font-semibold">
                <span>Còn phải thu</span>
                <span className="tabular-nums">{formatVND(selected.debt_amount)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 no-print">
              <button onClick={() => window.print()} className="urbn-btn-secondary text-xs">
                <Printer className="w-3.5 h-3.5" /> In phiếu
              </button>
              <button
                onClick={() => exportInvoiceToPdf(selected)}
                className="urbn-btn-primary text-xs"
              >
                <FileDown className="w-3.5 h-3.5" /> Tải PDF
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
