"use client";

import React, { useMemo } from "react";
import { Check, X, CalendarCheck } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { formatDateVN } from "@/lib/utils";
import type { ViewingBooking } from "@/lib/types";

export default function BookingsPage() {
  const { dbReady, refreshTick } = useApp();

  const bookings = useMemo(() => {
    if (!dbReady || !dbEngine.isReady()) return [] as ViewingBooking[];
    return dbEngine.query<ViewingBooking>(`
      SELECT vb.*, r.room_code, r.name AS room_name, p.name AS property_name
      FROM viewing_bookings vb
      JOIN rooms r ON vb.room_id = r.id
      JOIN properties p ON r.property_id = p.id
      ORDER BY vb.preferred_date ASC, vb.id DESC
    `);
  }, [dbReady, refreshTick]);

  const setStatus = async (id: number, status: string) => {
    await dbEngine.execute("UPDATE viewing_bookings SET status = ? WHERE id = ?", [status, id]);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
          Lịch hẹn xem phòng
        </h1>
        <p className="text-[13px] text-[#737373]">
          Quản lý yêu cầu đặt lịch từ khách truy cập trên trang công khai TroSmart.
        </p>
      </div>

      <div className="urbn-card overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#EBEBEB] text-[11px] text-[#737373] uppercase tracking-wider bg-[#FAFAFA]">
              <th className="py-3 px-4 font-semibold">Khách hẹn</th>
              <th className="py-3 px-4 font-semibold">Phòng quan tâm</th>
              <th className="py-3 px-4 font-semibold">Thời gian hẹn</th>
              <th className="py-3 px-4 font-semibold">Lời nhắn</th>
              <th className="py-3 px-4 font-semibold">Trạng thái</th>
              <th className="py-3 px-4 font-semibold text-right">Xử lý</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0F0]">
            {bookings.map((b) => (
              <tr key={b.id} className="hover:bg-[#FAFAFA]">
                <td className="py-3 px-4">
                  <div className="font-semibold text-[#111111]">{b.visitor_name}</div>
                  <div className="text-[11px] text-[#737373]">{b.visitor_phone}</div>
                </td>
                <td className="py-3 px-4">
                  <div className="font-medium text-[#111111]">{b.room_code}</div>
                  <div className="text-[11px] text-[#737373]">{b.property_name}</div>
                </td>
                <td className="py-3 px-4 tabular-nums">
                  {formatDateVN(b.preferred_date)} · <strong>{b.preferred_time}</strong>
                </td>
                <td className="py-3 px-4 text-[12px] text-[#525252] max-w-xs truncate">
                  {b.message || "—"}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded-[4px] text-[11px] font-medium ${
                      b.status === "CONFIRMED" || b.status === "COMPLETED"
                        ? "bg-[#F0FDF4] text-[#16A34A]"
                        : b.status === "CANCELLED"
                        ? "bg-[#FEF2F2] text-[#DC2626]"
                        : "bg-[#F5F5F5] text-[#111111]"
                    }`}
                  >
                    {b.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="inline-flex items-center gap-1">
                    {b.status === "PENDING" && (
                      <button
                        onClick={() => setStatus(b.id, "CONFIRMED")}
                        className="px-2 py-1 rounded-[4px] bg-[#111111] text-white text-[11px] inline-flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" /> Duyệt
                      </button>
                    )}
                    {b.status === "CONFIRMED" && (
                      <button
                        onClick={() => setStatus(b.id, "COMPLETED")}
                        className="px-2 py-1 rounded-[4px] border border-[#E5E5E5] text-[11px] inline-flex items-center gap-1"
                      >
                        <CalendarCheck className="w-3 h-3" /> Hoàn tất
                      </button>
                    )}
                    {b.status !== "CANCELLED" && b.status !== "COMPLETED" && (
                      <button
                        onClick={() => setStatus(b.id, "CANCELLED")}
                        className="p-1 text-[#737373] hover:text-[#DC2626]"
                        title="Hủy lịch"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
