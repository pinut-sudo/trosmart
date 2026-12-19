"use client";

import React, { useMemo } from "react";
import { FileDown, Download, Sparkles } from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { generateFinancialForecast } from "@/lib/ai/analytics";
import { exportFinancialReportPdf, exportRowsToExcel } from "@/lib/export/exporters";
import { formatVND } from "@/lib/utils";

export default function ReportsPage() {
  const { dbReady, refreshTick } = useApp();

  const data = useMemo(() => {
    if (!dbReady || !dbEngine.isReady()) return null;
    const forecast = generateFinancialForecast(6);
    const debts = dbEngine.query<Record<string, unknown>>("SELECT * FROM v_unpaid_invoices");
    return { forecast, debts };
  }, [dbReady, refreshTick]);

  if (!data) return <div className="py-12 text-xs text-[#737373]">Đang tính toán dự báo AI...</div>;

  const { forecast, debts } = data;
  const chartData = forecast.series.map((p) => ({
    month: p.month.slice(2),
    actual: p.actualRevenue ? Math.round((p.actualRevenue / 1000000) * 10) / 10 : null,
    predicted: p.forecastRevenue ? Math.round((p.forecastRevenue / 1000000) * 10) / 10 : null,
    vacancy: p.vacancyRate,
  }));

  const handleExportPdf = () => {
    exportFinancialReportPdf(
      [
        { label: "Doanh thu dự báo 6 tháng tới", value: formatVND(forecast.projected6mRevenue) },
        { label: "Lợi nhuận dự báo 6 tháng tới", value: formatVND(forecast.projected6mProfit) },
        { label: "Tốc độ tăng trưởng / tháng (OLS)", value: formatVND(forecast.slopePerMonth) },
        { label: "Tỷ lệ trống trung bình dự báo", value: `${forecast.avgVacancyRate}%` },
      ],
      forecast.series,
      debts
    );
  };

  const handleExportExcel = () => {
    exportRowsToExcel(
      [
        {
          name: "DuBaoAI_6Thang",
          rows: forecast.series.map((p) => ({
            Thang: p.month,
            Loai: p.isForecast ? "Dự báo AI" : "Thực tế",
            DoanhThu: p.isForecast ? p.forecastRevenue : p.actualRevenue,
            LoiNhuan: p.isForecast ? p.forecastProfit : p.actualProfit,
            TyLeTrongPct: p.vacancyRate,
          })),
        },
        { name: "CongNo", rows: debts },
      ],
      "TroSmart_Bao_Cao_AI.xlsx"
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em] inline-flex items-center gap-2">
            Báo cáo & Dự báo AI (OLS)
            <Sparkles className="w-4 h-4 text-[#16A34A]" />
          </h1>
          <p className="text-[13px] text-[#737373]">
            Hồi quy tuyến tính (Ordinary Least Squares) dự báo doanh thu, lợi nhuận và tỷ lệ trống 6 tháng tới.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleExportExcel} className="urbn-btn-secondary text-xs">
            <Download className="w-3.5 h-3.5" /> Xuất Excel
          </button>
          <button onClick={handleExportPdf} className="urbn-btn-primary text-xs">
            <FileDown className="w-3.5 h-3.5" /> Xuất PDF
          </button>
        </div>
      </div>

      <div className="bg-[#F7F7F7] p-3 rounded-[6px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4">
          <div className="text-[12px] text-[#737373]">Dự báo doanh thu 6T tới</div>
          <div className="text-[22px] font-semibold text-[#111111] tabular-nums mt-1">
            {formatVND(forecast.projected6mRevenue)}
          </div>
        </div>
        <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4">
          <div className="text-[12px] text-[#737373]">Dự báo lợi nhuận 6T tới</div>
          <div className="text-[22px] font-semibold text-[#16A34A] tabular-nums mt-1">
            {formatVND(forecast.projected6mProfit)}
          </div>
        </div>
        <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4">
          <div className="text-[12px] text-[#737373]">Độ dốc tăng trưởng / tháng</div>
          <div className="text-[22px] font-semibold text-[#111111] tabular-nums mt-1">
            {forecast.slopePerMonth >= 0 ? "+" : ""}
            {formatVND(forecast.slopePerMonth)}
          </div>
        </div>
        <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4">
          <div className="text-[12px] text-[#737373]">Tỷ lệ trống TB dự báo</div>
          <div className="text-[22px] font-semibold text-[#111111] tabular-nums mt-1">
            {forecast.avgVacancyRate}%
          </div>
        </div>
      </div>

      <div className="urbn-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[15px] font-semibold text-[#111111]">
            Biểu đồ Doanh thu Thực tế vs Dự báo AI (triệu VNĐ)
          </h2>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#111111]" /> Thực tế
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#16A34A]" /> Dự báo AI
            </span>
          </div>
        </div>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid stroke="#F0F0F0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#8A8A8A" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#8A8A8A" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}tr`} />
              <Tooltip
                contentStyle={{ borderRadius: 6, border: "1px solid #EBEBEB", fontSize: 12 }}
              />
              <Bar dataKey="actual" name="Thực tế (tr)" fill="#1A1A1A" radius={[2, 2, 0, 0]} barSize={18} />
              <Bar dataKey="predicted" name="Dự báo AI (tr)" fill="#22C55E" radius={[2, 2, 0, 0]} barSize={18} />
              <Line type="monotone" dataKey="vacancy" name="Tỷ lệ trống (%)" stroke="#A3A3A3" strokeDasharray="4 4" dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
