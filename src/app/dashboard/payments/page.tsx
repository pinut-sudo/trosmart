"use client";

import React, { useMemo, useState } from "react";
import { CreditCard, QrCode, CheckCircle2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { Modal } from "@/components/Modal";
import { formatDateVN, formatVND, getTodayISO, INVOICE_STATUS_META } from "@/lib/utils";
import type { Invoice, Payment } from "@/lib/types";

export default function PaymentsPage() {
  const { dbReady, session, refreshTick } = useApp();
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<"BANK_TRANSFER" | "MOMO" | "VNPAY" | "CASH">("BANK_TRANSFER");
  const [refNo, setRefNo] = useState("");

  const { unpaidInvoices, payments } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady() || !session) {
      return { unpaidInvoices: [] as Invoice[], payments: [] as Payment[] };
    }
    const tenantClause = session.user.role === "TENANT" ? "AND i.tenant_id = ?" : "";
    const params = session.user.role === "TENANT" ? [session.tenant_id ?? -1] : [];

    const invs = dbEngine.query<Invoice>(
      `SELECT i.*, r.room_code, p.name AS property_name, t.full_name AS tenant_name
       FROM invoices i
       JOIN rooms r ON i.room_id = r.id
       JOIN properties p ON r.property_id = p.id
       JOIN tenants t ON i.tenant_id = t.id
       WHERE i.debt_amount > 0 ${tenantClause}
       ORDER BY i.due_date ASC`,
      params
    );

    const pays = dbEngine.query<Payment>(
      `SELECT pay.*, i.invoice_code, i.billing_month, r.room_code, t.full_name AS tenant_name
       FROM payments pay
       JOIN invoices i ON pay.invoice_id = i.id
       JOIN rooms r ON i.room_id = r.id
       JOIN tenants t ON i.tenant_id = t.id
       ${session.user.role === "TENANT" ? "WHERE i.tenant_id = ?" : ""}
       ORDER BY pay.payment_date DESC, pay.id DESC`,
      params
    );
    return { unpaidInvoices: invs, payments: pays };
  }, [dbReady, session, refreshTick]);

  const openPay = (inv: Invoice) => {
    setPayingInvoice(inv);
    setAmount(inv.debt_amount);
    setMethod("BANK_TRANSFER");
    setRefNo(`QR-${Date.now().toString().slice(-6)}`);
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice || amount <= 0 || amount > payingInvoice.debt_amount) return;
    if (session?.user.role === "TENANT" && method === "CASH") return;

    const payCode = `PAY-${Date.now().toString().slice(-6)}`;
    const nextPaid = payingInvoice.paid_amount + amount;
    const nextDebt = Math.max(0, payingInvoice.total_amount - nextPaid);
    const nextStatus = nextDebt === 0 ? "PAID" : "PARTIAL";

    await dbEngine.runTransaction(() => {
      dbEngine.query(
        `INSERT INTO payments (payment_code, invoice_id, amount, payment_method, payment_date, reference_no, received_by, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          payCode,
          payingInvoice.id,
          amount,
          method,
          getTodayISO(),
          refNo,
          session?.user.id ?? 2,
          `Thanh toán hóa đơn ${payingInvoice.invoice_code}`,
        ]
      );
      dbEngine.query(
        `UPDATE invoices SET paid_amount = ?, debt_amount = ?, status = ? WHERE id = ?`,
        [nextPaid, nextDebt, nextStatus, payingInvoice.id]
      );
      dbEngine.query(
        `INSERT INTO transactions (property_id, type, category, amount, transaction_date, reference_invoice_id, description, created_by)
         VALUES ((SELECT property_id FROM rooms WHERE id = ?), 'INCOME', 'Tiền phòng & Dịch vụ', ?, ?, ?, ?, ?)`,
        [
          payingInvoice.room_id,
          amount,
          getTodayISO(),
          payingInvoice.id,
          `Thu hóa đơn ${payingInvoice.invoice_code} (${method})`,
          session?.user.id ?? 2,
        ]
      );
    });
    setPayingInvoice(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
          Thanh toán & Công nợ
        </h1>
        <p className="text-[13px] text-[#737373]">
          Ghi nhận thanh toán trực tuyến VietQR / MoMo / VNPay và đồng bộ tự động vào sổ quỹ thu chi.
        </p>
      </div>

      {/* Pending Receivables */}
      <section className="space-y-3">
        <h2 className="text-[15px] font-semibold text-[#111111]">
          Hóa đơn cần thanh toán ({unpaidInvoices.length})
        </h2>
        {unpaidInvoices.length === 0 ? (
          <div className="urbn-card p-8 text-center text-xs text-[#16A34A] inline-flex items-center justify-center gap-2 w-full">
            <CheckCircle2 className="w-4 h-4" /> Không còn công nợ tồn đọng.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {unpaidInvoices.map((inv) => {
              const meta = INVOICE_STATUS_META[inv.status] ?? INVOICE_STATUS_META.UNPAID;
              return (
                <div
                  key={inv.id}
                  className="urbn-card p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-semibold text-[#111111]">
                        Phòng {inv.room_code}
                      </span>
                      <span className={`px-2 py-0.5 rounded-[4px] text-[10px] font-medium ${meta.badge}`}>
                        {meta.label}
                      </span>
                    </div>
                    <div className="text-[12px] text-[#737373] mt-0.5">
                      {inv.tenant_name} · {inv.invoice_code}
                    </div>
                    <div className="text-[16px] font-semibold text-[#DC2626] tabular-nums mt-2">
                      Còn nợ: {formatVND(inv.debt_amount)}
                    </div>
                  </div>
                  <button onClick={() => openPay(inv)} className="urbn-btn-primary text-xs shrink-0">
                    <CreditCard className="w-3.5 h-3.5" /> Thanh toán
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Payment History Table */}
      <section className="space-y-3">
        <h2 className="text-[15px] font-semibold text-[#111111]">Lịch sử giao dịch gần đây</h2>
        <div className="urbn-card overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#EBEBEB] text-[11px] text-[#737373] uppercase tracking-wider bg-[#FAFAFA]">
                <th className="py-3 px-4 font-semibold">Mã GD</th>
                <th className="py-3 px-4 font-semibold">Hóa đơn / Phòng</th>
                <th className="py-3 px-4 font-semibold">Phương thức</th>
                <th className="py-3 px-4 font-semibold">Ngày thu</th>
                <th className="py-3 px-4 font-semibold text-right">Số tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0F0]">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAFAFA]">
                  <td className="py-3 px-4 font-medium text-[#111111]">{p.payment_code}</td>
                  <td className="py-3 px-4">
                    <div>
                      {p.room_code} · {p.tenant_name}
                    </div>
                    <div className="text-[11px] text-[#8A8A8A]">{p.invoice_code}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-[4px] bg-[#F5F5F5] text-[11px] font-medium">
                      {p.payment_method}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#525252] tabular-nums">
                    {formatDateVN(p.payment_date)}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-[#16A34A] tabular-nums">
                    +{formatVND(p.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(payingInvoice)}
        onClose={() => setPayingInvoice(null)}
        title="Xác nhận thanh toán hóa đơn"
        subtitle={payingInvoice ? `${payingInvoice.invoice_code} · Phòng ${payingInvoice.room_code}` : ""}
        maxWidth="md"
      >
        {payingInvoice && (
          <form onSubmit={handleConfirmPayment} className="space-y-4">
            {/* Minimalist VietQR Visual Box */}
            <div className="p-4 rounded-[6px] bg-[#FAFAFA] border border-[#EBEBEB] flex items-center gap-4">
              <div className="w-16 h-16 rounded-[6px] bg-[#111111] text-white flex items-center justify-center shrink-0">
                <QrCode className="w-9 h-9" />
              </div>
              <div className="text-[12px]">
                <div className="font-semibold text-[#111111]">VietQR · Vietcombank</div>
                <div className="text-[#525252] mt-0.5">STK: 0123456789 · NGUYEN VAN MINH</div>
                <div className="text-[#737373] mt-0.5">
                  Nội dung: {payingInvoice.invoice_code}
                </div>
              </div>
            </div>

            <div>
              <label className="urbn-label">Số tiền thanh toán (VNĐ)</label>
              <input
                type="number"
                required
                min={1000}
                max={payingInvoice.debt_amount}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="urbn-input tabular-nums font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="urbn-label">Phương thức</label>
                <select
                  value={method}
                  onChange={(e) =>
                    setMethod(e.target.value as "BANK_TRANSFER" | "MOMO" | "VNPAY" | "CASH")
                  }
                  className="urbn-input"
                >
                  <option value="BANK_TRANSFER">Chuyển khoản VietQR</option>
                  <option value="MOMO">Ví MoMo</option>
                  <option value="VNPAY">VNPay</option>
                  {session?.user.role !== "TENANT" && <option value="CASH">Tiền mặt</option>}
                </select>
              </div>
              <div>
                <label className="urbn-label">Mã tham chiếu</label>
                <input
                  type="text"
                  value={refNo}
                  onChange={(e) => setRefNo(e.target.value)}
                  className="urbn-input"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayingInvoice(null)}
                className="urbn-btn-secondary"
              >
                Hủy
              </button>
              <button type="submit" className="urbn-btn-primary">
                Xác nhận đã thu tiền
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
