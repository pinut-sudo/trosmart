"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  Plus,
  MapPin,
  Pencil,
  TrendingUp,
  AlertTriangle,
  Receipt,
  FileSignature,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { detectUtilityAnomalies } from "@/lib/ai/analytics";
import {
  formatVND,
  formatDateVN,
  getRoomImage,
  ROOM_STATUS_META,
  INVOICE_STATUS_META,
} from "@/lib/utils";
import type { Contract, Invoice, Room } from "@/lib/types";

function MiniSparkline({ data }: { data: number[] }) {
  const pts = data.map((v, i) => ({ i, v }));
  return (
    <div className="w-[74px] h-[34px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={pts}>
          <Line
            type="linear"
            dataKey="v"
            stroke="#111111"
            strokeWidth={1.3}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function SmartScoreGauge({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 28;
  const circumference = Math.PI * radius;
  const filled = (clamped / 100) * circumference;

  return (
    <svg width="72" height="40" viewBox="0 0 72 40" className="shrink-0">
      <path
        d="M 8 36 A 28 28 0 0 1 64 36"
        fill="none"
        stroke="#EBEBEB"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M 8 36 A 28 28 0 0 1 64 36"
        fill="none"
        stroke="#16A34A"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`}
      />
      {/* Needle dot */}
      <circle cx="36" cy="36" r="2.5" fill="#111111" />
      <line
        x1="36"
        y1="36"
        x2={36 + 20 * Math.cos(Math.PI - (clamped / 100) * Math.PI)}
        y2={36 - 20 * Math.sin(Math.PI - (clamped / 100) * Math.PI)}
        stroke="#111111"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function DashboardOverviewPage() {
  const { dbReady, session, refreshTick } = useApp();
  const [roomTab, setRoomTab] = useState<"ALL" | "OCCUPIED" | "AVAILABLE" | "MAINTENANCE" | "RESERVED">("ALL");
  const [effMode, setEffMode] = useState<"pct" | "vnd">("pct");

  const data = useMemo(() => {
    if (!dbReady || !dbEngine.isReady() || !session) return null;

    if (session.user.role === "TENANT") {
      const myContract = dbEngine.queryOne<Contract>(
        `SELECT c.*, r.room_code, p.name AS property_name
         FROM contracts c
         JOIN rooms r ON c.room_id = r.id
         JOIN properties p ON r.property_id = p.id
         WHERE c.tenant_id = ? AND c.status = 'ACTIVE'
         LIMIT 1`,
        [session.tenant_id ?? -1]
      );
      const myInvoices = dbEngine.query<Invoice>(
        `SELECT i.*, r.room_code, p.name AS property_name
         FROM invoices i
         JOIN rooms r ON i.room_id = r.id
         JOIN properties p ON r.property_id = p.id
         WHERE i.tenant_id = ?
         ORDER BY i.billing_month DESC LIMIT 6`,
        [session.tenant_id ?? -1]
      );
      const myRoom = myContract
        ? dbEngine.queryOne<Room>(
            `SELECT r.*, p.name AS property_name, p.address AS property_address, p.district AS property_district
             FROM rooms r JOIN properties p ON r.property_id = p.id WHERE r.id = ?`,
            [myContract.room_id]
          )
        : null;
      return { isTenant: true as const, myContract, myInvoices, myRoom };
    }

    const rooms = dbEngine.query<Room>(`
      SELECT r.*, p.name AS property_name, p.district AS property_district,
             f.name AS floor_name, f.floor_number
      FROM rooms r
      JOIN properties p ON r.property_id = p.id
      JOIN floors f ON r.floor_id = f.id
      ORDER BY r.id ASC
    `);

    const monthlyFinance = dbEngine.query<{
      month: string;
      total_income: number;
      total_expense: number;
      net_profit: number;
    }>("SELECT * FROM v_monthly_finance ORDER BY month ASC");

    const unpaid = dbEngine.query<{
      invoice_code: string;
      room_code: string;
      debt_amount: number;
    }>("SELECT invoice_code, room_code, debt_amount FROM v_unpaid_invoices");

    const bookingsCount =
      dbEngine.queryOne<{ cnt: number }>(
        "SELECT COUNT(*) AS cnt FROM viewing_bookings WHERE status = 'PENDING'"
      )?.cnt ?? 0;

    const anomalies = detectUtilityAnomalies(30);

    const floorEfficiency = dbEngine.query<{
      floor_name: string;
      property_name: string;
      total_rooms: number;
      occupied_rooms: number;
      potential_revenue: number;
    }>(`
      SELECT f.name AS floor_name, p.name AS property_name,
             COUNT(r.id) AS total_rooms,
             SUM(CASE WHEN r.status = 'OCCUPIED' THEN 1 ELSE 0 END) AS occupied_rooms,
             SUM(CASE WHEN r.status = 'OCCUPIED' THEN r.base_price ELSE 0 END) AS potential_revenue
      FROM floors f
      JOIN properties p ON f.property_id = p.id
      LEFT JOIN rooms r ON r.floor_id = f.id
      GROUP BY f.id
      ORDER BY (SUM(CASE WHEN r.status = 'OCCUPIED' THEN 1.0 ELSE 0.0 END) / MAX(COUNT(r.id), 1)) DESC
    `);

    const occupiedCount = rooms.filter((r) => r.status === "OCCUPIED").length;
    const availableCount = rooms.filter((r) => r.status === "AVAILABLE").length;
    const maintenanceCount = rooms.filter((r) => r.status === "MAINTENANCE").length;
    const reservedCount = rooms.filter((r) => r.status === "RESERVED").length;
    const occRate = rooms.length > 0 ? Math.round((occupiedCount / rooms.length) * 100) : 0;

    const totalIncome6m = monthlyFinance.reduce((s, m) => s + Number(m.total_income), 0);
    const totalProfit6m = monthlyFinance.reduce((s, m) => s + Number(m.net_profit), 0);
    const avgIncome = monthlyFinance.length > 0 ? Math.round(totalIncome6m / monthlyFinance.length) : 0;
    const totalDebt = unpaid.reduce((s, u) => s + Number(u.debt_amount), 0);

    // Smart operational score (0–100)
    const smartScore = Math.min(
      98,
      Math.max(45, Math.round(occRate * 0.55 + (100 - Math.min(35, unpaid.length * 6)) * 0.45))
    );

    return {
      isTenant: false as const,
      rooms,
      monthlyFinance,
      unpaid,
      bookingsCount,
      anomalies,
      floorEfficiency,
      occupiedCount,
      availableCount,
      maintenanceCount,
      reservedCount,
      occRate,
      totalIncome6m,
      totalProfit6m,
      avgIncome,
      totalDebt,
      smartScore,
    };
  }, [dbReady, session, refreshTick]);

  if (!data) {
    return <div className="py-16 text-center text-xs text-[#737373]">Đang tải dữ liệu...</div>;
  }

  // TENANT DASHBOARD VIEW (URBN Clean Minimalist)
  if (data.isTenant) {
    const unpaidTotal = data.myInvoices.reduce((s, i) => s + Number(i.debt_amount), 0);
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
              Không gian Người thuê
            </h1>
            <p className="text-[13px] text-[#737373]">
              Xin chào {session?.user.full_name} — theo dõi hợp đồng, hóa đơn và dịch vụ phòng của bạn.
            </p>
          </div>
          <Link href="/dashboard/maintenance" className="urbn-btn-primary text-xs">
            Báo sự cố sửa chữa
          </Link>
        </div>

        <div className="bg-[#F7F7F7] p-3 rounded-[6px] grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4">
            <div className="text-[12px] text-[#737373]">Phòng đang thuê</div>
            <div className="text-[26px] font-semibold text-[#111111] mt-1">
              {data.myContract?.room_code ?? "Chưa có"}
            </div>
            <div className="text-[11px] text-[#737373] mt-2">
              {data.myContract?.property_name ?? "Liên hệ quản lý để ký hợp đồng"}
            </div>
          </div>

          <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4">
            <div className="text-[12px] text-[#737373]">Giá thuê hàng tháng</div>
            <div className="text-[26px] font-semibold text-[#111111] tabular-nums mt-1">
              {formatVND(data.myContract?.monthly_rent ?? 0)}
            </div>
            <div className="text-[11px] text-[#16A34A] mt-2">
              Hạn HĐ: {formatDateVN(data.myContract?.end_date)}
            </div>
          </div>

          <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4">
            <div className="text-[12px] text-[#737373]">Công nợ cần thanh toán</div>
            <div className="text-[26px] font-semibold text-[#111111] tabular-nums mt-1">
              {formatVND(unpaidTotal)}
            </div>
            <Link
              href="/dashboard/payments"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#111111] mt-2 hover:underline"
            >
              Thanh toán VietQR ngay <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {data.myRoom && (
            <div className="lg:col-span-5 urbn-card p-5">
              <div className="text-[15px] font-semibold text-[#111111] mb-3 flex items-center gap-2">
                <FileSignature className="w-4 h-4" /> Thông tin phòng của bạn
              </div>
              <div className="aspect-[16/10] rounded-[5px] overflow-hidden bg-[#F5F5F5] mb-3">
                <img
                  src={getRoomImage(data.myRoom.id, data.myRoom.image_url)}
                  alt={data.myRoom.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-[15px] font-semibold">{data.myRoom.name}</div>
              <div className="text-[12px] text-[#737373] mt-0.5">
                {data.myRoom.area_m2} m² · {data.myRoom.property_address}, {data.myRoom.property_district}
              </div>
              <div className="text-[12px] text-[#525252] mt-2">{data.myRoom.amenities}</div>
            </div>
          )}

          <div className="lg:col-span-7 urbn-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="text-[15px] font-semibold text-[#111111] flex items-center gap-2">
                <Receipt className="w-4 h-4" /> Hóa đơn gần đây
              </div>
              <Link href="/dashboard/invoices" className="text-[12px] text-[#737373] hover:text-[#111111]">
                Xem tất cả →
              </Link>
            </div>
            <div className="divide-y divide-[#F0F0F0]">
              {data.myInvoices.map((inv) => {
                const st = INVOICE_STATUS_META[inv.status] ?? INVOICE_STATUS_META.UNPAID;
                return (
                  <div key={inv.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[13px] font-semibold text-[#111111]">{inv.invoice_code}</div>
                      <div className="text-[11px] text-[#737373]">
                        Kỳ {inv.billing_month} · Hạn {formatDateVN(inv.due_date)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[13px] font-semibold tabular-nums">
                        {formatVND(inv.total_amount)}
                      </div>
                      <span className={`inline-block mt-0.5 text-[10px] font-medium px-2 py-0.5 rounded-[4px] ${st.badge}`}>
                        {st.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // LANDLORD / ADMIN URBN ANALYTICS DASHBOARD (Exact mirror of Behance Module 5!)
  const filteredRooms = data.rooms.filter((r) => {
    if (roomTab === "ALL") return true;
    return r.status === roomTab;
  });

  const chartData = data.monthlyFinance.map((m) => ({
    month: m.month.slice(5) + "/" + m.month.slice(2, 4),
    income: Math.round(Number(m.total_income) / 1000000 * 10) / 10,
    expense: Math.round(Number(m.total_expense) / 1000000 * 10) / 10,
    profit: Math.round(Number(m.net_profit) / 1000000 * 10) / 10,
  }));

  const avgIncomeM = Math.round((data.avgIncome / 1000000) * 10) / 10;

  return (
    <div className="space-y-6">
      {/* 1. URBN TOP KPI SUMMARY ROW (4 crisp white cards inside subtle #F7F7F7 strip) */}
      <section className="bg-[#F7F7F7] p-3 rounded-[6px] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {/* Card 1: Smart Score + Semi-Circular Emerald Gauge */}
        <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4 flex flex-col justify-between min-h-[126px]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[12px] text-[#737373] font-medium">Smart score</div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-[28px] font-semibold text-[#111111] tabular-nums leading-none">
                  {data.smartScore}
                </span>
                <span className="text-[12px] text-[#A3A3A3] tabular-nums">/ 100</span>
              </div>
            </div>
            <SmartScoreGauge score={data.smartScore} />
          </div>
          <div className="mt-3 pt-2.5 border-t border-[#F5F5F5] flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-[#16A34A]">
              <ArrowUpRight className="w-3 h-3" /> 14%{" "}
              <span className="text-[#8A8A8A] font-normal">Tháng trước</span>
            </span>
            <Link
              href="/dashboard/reports"
              className="text-[#525252] hover:text-[#111111] font-medium inline-flex items-center gap-0.5"
            >
              Xem thêm <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Card 2: Occupied Rooms + Sparkline */}
        <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4 flex flex-col justify-between min-h-[126px]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[12px] text-[#737373] font-medium">Phòng đang thuê</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-[28px] font-semibold text-[#111111] tabular-nums leading-none">
                  {data.occupiedCount}
                </span>
                <span className="text-[12px] text-[#A3A3A3] tabular-nums">/ {data.rooms.length}</span>
              </div>
            </div>
            <MiniSparkline data={[7, 8, 8, 9, 10, 9, 10, 10]} />
          </div>
          <div className="mt-3 pt-2.5 border-t border-[#F5F5F5] flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-[#16A34A]">
              <ArrowUpRight className="w-3 h-3" /> {data.occRate}%{" "}
              <span className="text-[#8A8A8A] font-normal">Tỷ lệ lấp đầy</span>
            </span>
            <Link
              href="/dashboard/rooms"
              className="text-[#525252] hover:text-[#111111] font-medium inline-flex items-center gap-0.5"
            >
              Xem thêm <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Card 3: Pending Bookings & Leads + Sparkline */}
        <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4 flex flex-col justify-between min-h-[126px]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[12px] text-[#737373] font-medium">Lịch xem phòng & Khách</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-[28px] font-semibold text-[#111111] tabular-nums leading-none">
                  {data.bookingsCount}
                </span>
                <span className="text-[12px] text-[#A3A3A3]">chờ duyệt</span>
              </div>
            </div>
            <MiniSparkline data={[2, 3, 2, 4, 5, 4, 6, 7]} />
          </div>
          <div className="mt-3 pt-2.5 border-t border-[#F5F5F5] flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-[#16A34A]">
              <ArrowUpRight className="w-3 h-3" /> {data.availableCount} trống{" "}
              <span className="text-[#8A8A8A] font-normal">Sẵn sàng</span>
            </span>
            <Link
              href="/dashboard/bookings"
              className="text-[#525252] hover:text-[#111111] font-medium inline-flex items-center gap-0.5"
            >
              Xem thêm <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Card 4: Unpaid Debt & AI Anomalies + Sparkline */}
        <div className="bg-white border border-[#EFEFEF] rounded-[6px] p-4 flex flex-col justify-between min-h-[126px]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[12px] text-[#737373] font-medium">Công nợ hiện hành</div>
              <div className="mt-1">
                <span className="text-[24px] font-semibold text-[#111111] tabular-nums leading-none">
                  {formatVND(data.totalDebt)}
                </span>
              </div>
            </div>
            <MiniSparkline data={[5, 8, 6, 9, 7, 11, 8, 4]} />
          </div>
          <div className="mt-3 pt-2.5 border-t border-[#F5F5F5] flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-[#B45309]">
              <AlertTriangle className="w-3 h-3" /> {data.anomalies.length} cảnh báo AI
            </span>
            <Link
              href="/dashboard/payments"
              className="text-[#525252] hover:text-[#111111] font-medium inline-flex items-center gap-0.5"
            >
              Xem thêm <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </section>

      {/* 2. URBN ANALYTICS CHARTS ROW (Total Sales Line + Grouped Bar Chart) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 border-t border-b border-[#EBEBEB]">
        {/* Left: Comparative Line Chart (Total Revenue vs Expense + Average dashed line) */}
        <div className="lg:col-span-7 py-5 lg:pr-6 lg:border-r border-[#EBEBEB]">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="text-[12px] text-[#737373] font-medium">Tổng doanh thu (6 tháng)</div>
              <div className="text-[24px] font-semibold text-[#111111] tabular-nums tracking-[-0.02em] mt-0.5">
                {formatVND(data.totalIncome6m)}
              </div>
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-[#111111] font-medium">
                <span className="w-2 h-2 rounded-full bg-[#111111]" /> Doanh thu (tr)
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#8A8A8A]">
                <span className="w-2 h-2 rounded-full bg-[#D4D4D4]" /> Chi phí (tr)
              </span>
            </div>
          </div>

          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#F2F2F2" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: "#8A8A8A" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#8A8A8A" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}tr`}
                />
                <Tooltip
                  formatter={(v: unknown, name: unknown) => [
                    `${v} triệu VNĐ`,
                    name === "income" ? "Doanh thu" : "Chi phí",
                  ]}
                  contentStyle={{
                    borderRadius: 6,
                    border: "1px solid #EBEBEB",
                    fontSize: 12,
                  }}
                />
                <ReferenceLine
                  y={avgIncomeM}
                  stroke="#A3A3A3"
                  strokeDasharray="3 3"
                  label={{
                    value: "Trung bình",
                    position: "insideTopLeft",
                    fill: "#737373",
                    fontSize: 10,
                  }}
                />
                <Line
                  type="linear"
                  dataKey="income"
                  stroke="#111111"
                  strokeWidth={1.8}
                  dot={{ r: 2.5, fill: "#111111" }}
                  activeDot={{ r: 4.5, fill: "#111111" }}
                />
                <Line
                  type="linear"
                  dataKey="expense"
                  stroke="#C4C4C4"
                  strokeWidth={1.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Grouped Vertical Bar Chart (Income vs Net Profit — URBN #1A1A1A vs #D4D4D4) */}
        <div className="lg:col-span-5 py-5 lg:pl-6 border-t lg:border-t-0 border-[#EBEBEB]">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="text-[12px] text-[#737373] font-medium">Lợi nhuận ròng (6 tháng)</div>
              <div className="text-[24px] font-semibold text-[#111111] tabular-nums tracking-[-0.02em] mt-0.5">
                {formatVND(data.totalProfit6m)}
              </div>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-[#111111] font-medium">
                <span className="w-2 h-2 rounded-full bg-[#1A1A1A]" /> Doanh thu
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#8A8A8A]">
                <span className="w-2 h-2 rounded-full bg-[#D4D4D4]" /> Lợi nhuận
              </span>
            </div>
          </div>

          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }} barGap={3}>
                <CartesianGrid stroke="#F2F2F2" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: "#8A8A8A" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#8A8A8A" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}tr`}
                />
                <Tooltip
                  formatter={(v: unknown, name: unknown) => [
                    `${v} triệu VNĐ`,
                    name === "income" ? "Doanh thu" : "Lợi nhuận",
                  ]}
                  contentStyle={{
                    borderRadius: 6,
                    border: "1px solid #EBEBEB",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="income" fill="#1A1A1A" radius={[2, 2, 0, 0]} barSize={8} />
                <Bar dataKey="profit" fill="#D4D4D4" radius={[2, 2, 0, 0]} barSize={8} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* 3. URBN BOTTOM MANAGEMENT ROW: ACTIVE ROOMS + FLOOR EFFICIENCY */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Active Rooms & Listings (URBN Active Advertisements pattern) */}
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-[18px] font-semibold text-[#111111] tracking-[-0.01em]">
              Danh sách phòng & Tin đăng
            </h2>
            <Link href="/dashboard/rooms" className="urbn-btn-primary text-[12px] px-3 py-1.5">
              <Plus className="w-3.5 h-3.5" /> Thêm phòng
            </Link>
          </div>

          {/* Filter Tabs with Count */}
          <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-[#EBEBEB] text-[12px]">
            {[
              { id: "ALL", label: "Tất cả", count: data.rooms.length },
              { id: "OCCUPIED", label: "Đang thuê", count: data.occupiedCount },
              { id: "AVAILABLE", label: "Còn trống", count: data.availableCount },
              { id: "RESERVED", label: "Đã đặt cọc", count: data.reservedCount },
              { id: "MAINTENANCE", label: "Bảo trì", count: data.maintenanceCount },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() =>
                  setRoomTab(t.id as "ALL" | "OCCUPIED" | "AVAILABLE" | "MAINTENANCE" | "RESERVED")
                }
                className={`px-3 py-1.5 rounded-[5px] transition-colors inline-flex items-center gap-1.5 ${
                  roomTab === t.id
                    ? "bg-[#F5F5F5] text-[#111111] font-semibold border border-[#E5E5E5]"
                    : "text-[#737373] hover:text-[#111111]"
                }`}
              >
                <span>{t.label}</span>
                <span className="text-[11px] text-[#8A8A8A] tabular-nums">{t.count}</span>
              </button>
            ))}
          </div>

          {/* URBN Listing Rows */}
          <div className="divide-y divide-[#F0F0F0]">
            {filteredRooms.slice(0, 5).map((room) => {
              const st = ROOM_STATUS_META[room.status] ?? ROOM_STATUS_META.AVAILABLE;
              const miniBars = [35, 50, 42, 68, 90, 55, 48, 72, 60, 82, 52, 64];
              return (
                <div
                  key={room.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative w-[104px] h-[68px] rounded-[5px] overflow-hidden bg-[#F5F5F5] shrink-0">
                      <img
                        src={getRoomImage(room.id, room.image_url)}
                        alt={room.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-[3px] bg-black/70 text-white text-[10px] font-semibold">
                        {room.room_code}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-[#111111] tabular-nums">
                        {formatVND(room.base_price)}
                      </div>
                      <div className="text-[11px] text-[#737373] mt-0.5">
                        {room.area_m2} m² · Tầng {room.floor_number ?? 1} · Tối đa {room.max_occupants} người
                      </div>
                      <div className="text-[11px] text-[#8A8A8A] inline-flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{room.property_name}</span>
                      </div>
                    </div>
                  </div>

                  {/* Middle Status + Boost/Preview */}
                  <div className="flex items-center gap-5 shrink-0">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#111111]">
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </div>
                      <div className="mt-1.5">
                        <Link
                          href={`/rooms/${room.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] border border-[#E5E5E5] text-[11px] font-medium text-[#111111] hover:bg-[#F7F7F7] transition-colors"
                        >
                          <TrendingUp className="w-3 h-3" /> Xem tin
                        </Link>
                      </div>
                    </div>

                    {/* Mini View/Activity Histogram Bars (URBN signature detail) */}
                    <div className="hidden md:block w-[92px]">
                      <div className="h-7 flex items-end gap-[2px]">
                        {miniBars.map((h, i) => (
                          <div
                            key={i}
                            style={{ height: `${((h + room.id * 7) % 85) + 15}%` }}
                            className="flex-1 bg-[#D4D4D4] rounded-t-[1px]"
                          />
                        ))}
                      </div>
                      <div className="text-[10px] text-[#737373] mt-1 tabular-nums">
                        {room.is_public_listed ? "Đang niêm yết" : "Nội bộ"}
                      </div>
                    </div>

                    <Link
                      href="/dashboard/rooms"
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[#525252] hover:text-[#111111]"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Sửa
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Floor / Property Efficiency (URBN Realtor Efficiency ranked progress bars) */}
        <div className="lg:col-span-4 lg:border-l border-[#EBEBEB] lg:pl-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[16px] font-semibold text-[#111111] tracking-[-0.01em]">
              Hiệu suất lấp đầy tầng
            </h2>
            <div className="inline-flex border border-[#EBEBEB] rounded-[4px] p-0.5 text-[11px]">
              <button
                onClick={() => setEffMode("vnd")}
                className={`px-2 py-0.5 rounded-[3px] font-medium ${
                  effMode === "vnd" ? "bg-[#F5F5F5] text-[#111111]" : "text-[#8A8A8A]"
                }`}
              >
                VNĐ
              </button>
              <button
                onClick={() => setEffMode("pct")}
                className={`px-2 py-0.5 rounded-[3px] font-medium ${
                  effMode === "pct" ? "bg-[#F5F5F5] text-[#111111]" : "text-[#8A8A8A]"
                }`}
              >
                %
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {data.floorEfficiency.map((f, idx) => {
              const pct =
                f.total_rooms > 0 ? Math.round((f.occupied_rooms / f.total_rooms) * 1000) / 10 : 0;
              return (
                <div key={f.floor_name} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#F5F5F5] border border-[#E5E5E5] text-[10px] font-semibold text-[#111111] flex items-center justify-center shrink-0">
                        T{idx + 1}
                      </span>
                      <span className="font-medium text-[#111111] truncate">{f.floor_name}</span>
                    </div>
                    <span className="font-semibold text-[#111111] tabular-nums shrink-0">
                      {effMode === "pct"
                        ? `${pct}%`
                        : `${(f.potential_revenue / 1000000).toFixed(1)}tr`}
                    </span>
                  </div>
                  <div className="h-[3px] w-full bg-[#F0F0F0] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#111111] rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* AI Anomaly Compact Alert List */}
          {data.anomalies.length > 0 && (
            <div className="mt-7 pt-5 border-t border-[#EBEBEB]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[13px] font-semibold text-[#111111]">
                  Cảnh báo AI Điện / Nước
                </span>
                <Link
                  href="/dashboard/utilities"
                  className="text-[11px] text-[#737373] hover:text-[#111111]"
                >
                  Kiểm tra →
                </Link>
              </div>
              <div className="space-y-2">
                {data.anomalies.slice(0, 3).map((a) => (
                  <div
                    key={`${a.room_id}-${a.metric}`}
                    className="p-2.5 rounded-[5px] bg-[#FAFAFA] border border-[#EBEBEB] text-[11px]"
                  >
                    <div className="flex items-center justify-between font-semibold text-[#111111]">
                      <span>
                        Phòng {a.room_code} · {a.metric === "ELECTRIC" ? "Điện" : "Nước"}
                      </span>
                      <span className="text-[#DC2626] tabular-nums">+{a.increase_pct}%</span>
                    </div>
                    <div className="text-[#737373] mt-0.5">
                      {a.prev_usage} → {a.curr_usage} {a.metric === "ELECTRIC" ? "kWh" : "m³"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
