import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { Invoice, ForecastPoint } from "../types";
import { formatDateVN, formatNumber, removeVietnameseTones } from "../utils";

export function exportRowsToExcel(
  sheets: { name: string; rows: Record<string, unknown>[] }[],
  filename: string
): void {
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const ws = XLSX.utils.json_to_sheet(sheet.rows);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31));
  }
  XLSX.writeFile(wb, filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`);
}

export function exportInvoiceToPdf(invoice: Invoice): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const t = removeVietnameseTones;

  doc.setFillColor(26, 94, 235);
  doc.rect(0, 0, 210, 32, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text("TROSMART - HOA DON TIEN PHONG & DICH VU", 14, 15);
  doc.setFontSize(10);
  doc.text(`Ma hoa don: ${invoice.invoice_code}   |   Ky thanh toan: ${invoice.billing_month}`, 14, 24);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text(`Khu tro: ${t(invoice.property_name ?? "")}`, 14, 44);
  doc.text(`Phong: ${t(invoice.room_code ?? "")}`, 14, 51);
  doc.text(`Nguoi thue: ${t(invoice.tenant_name ?? "")} (${invoice.tenant_phone ?? ""})`, 14, 58);
  doc.text(`Han thanh toan: ${formatDateVN(invoice.due_date)}`, 140, 44);
  doc.text(`Trang thai: ${invoice.status}`, 140, 51);

  autoTable(doc, {
    startY: 66,
    head: [["STT", "Hang muc thanh toan", "So tien (VND)"]],
    body: [
      ["1", "Tien thue phong hang thang", formatNumber(invoice.room_fee)],
      ["2", "Tien dien sinh hoat", formatNumber(invoice.elec_fee)],
      ["3", "Tien nuoc sinh hoat", formatNumber(invoice.water_fee)],
      ["4", "Phi dich vu (WiFi, Giu xe, Ve sinh...)", formatNumber(invoice.service_fee)],
      ["5", "Phu phi khac", formatNumber(invoice.other_fee)],
      ["6", "Giam tru", `-${formatNumber(invoice.discount)}`],
    ],
    headStyles: { fillColor: [26, 94, 235] },
    styles: { fontSize: 10 },
    columnStyles: { 2: { halign: "right" } },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 130;
  doc.setFontSize(12);
  doc.text(`TONG CONG: ${formatNumber(invoice.total_amount)} VND`, 130, finalY + 12);
  doc.text(`DA THANH TOAN: ${formatNumber(invoice.paid_amount)} VND`, 130, finalY + 19);
  doc.setTextColor(190, 18, 60);
  doc.text(`CON PHAI THU: ${formatNumber(invoice.debt_amount)} VND`, 130, finalY + 26);

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(9);
  doc.text("Cam on quy khach da thanh toan dung han. Xuat tu he thong TroSmart.", 14, finalY + 42);

  doc.save(`${invoice.invoice_code}.pdf`);
}

export function exportFinancialReportPdf(
  kpis: { label: string; value: string }[],
  forecast: ForecastPoint[],
  debts: Record<string, unknown>[]
): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const t = removeVietnameseTones;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text("BAO CAO THONG KE & DU BAO AI - TROSMART", 14, 14);
  doc.setFontSize(9);
  doc.text(`Ngay xuat bao cao: ${formatDateVN(new Date().toISOString().slice(0, 10))}`, 14, 22);

  autoTable(doc, {
    startY: 36,
    head: [["Chi so tong quan (KPI)", "Gia tri"]],
    body: kpis.map((k) => [t(k.label), t(k.value)]),
    headStyles: { fillColor: [26, 94, 235] },
  });

  const y1 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 90;
  autoTable(doc, {
    startY: y1 + 10,
    head: [["Thang", "Loai", "Doanh thu (VND)", "Loi nhuan (VND)", "Ty le trong (%)"]],
    body: forecast.map((p) => [
      p.month,
      p.isForecast ? "Du bao AI" : "Thuc te",
      formatNumber(p.isForecast ? p.forecastRevenue : p.actualRevenue),
      formatNumber(p.isForecast ? p.forecastProfit : p.actualProfit),
      `${p.vacancyRate}%`,
    ]),
    headStyles: { fillColor: [16, 185, 129] },
    styles: { fontSize: 9 },
  });

  if (debts.length > 0) {
    const y2 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 180;
    autoTable(doc, {
      startY: y2 + 10,
      head: [["Ma HD", "Phong", "Khach thue", "Con no (VND)", "Trang thai"]],
      body: debts.map((d) => [
        String(d.invoice_code ?? ""),
        String(d.room_code ?? ""),
        t(String(d.tenant_name ?? "")),
        formatNumber(Number(d.debt_amount ?? 0)),
        String(d.status ?? ""),
      ]),
      headStyles: { fillColor: [225, 29, 72] },
      styles: { fontSize: 9 },
    });
  }

  doc.save("TroSmart_Bao_Cao_Thong_Ke.pdf");
}
