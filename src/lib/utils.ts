import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatVND(amount: number | null | undefined): string {
  const num = Number(amount ?? 0);
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatNumber(n: number | null | undefined): string {
  return new Intl.NumberFormat("vi-VN").format(Number(n ?? 0));
}

export function formatDateVN(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const clean = dateStr.slice(0, 10);
  const parts = clean.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function daysUntil(dateStr: string, refDateStr = "2026-12-19"): number {
  const target = new Date(dateStr.slice(0, 10) + "T00:00:00");
  const ref = new Date(refDateStr + "T00:00:00");
  return Math.ceil((target.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));
}

export function getTodayISO(): string {
  return "2026-12-19";
}

export function getCurrentMonth(): string {
  return "2026-12";
}

/**
 * Strips Vietnamese diacritics for PDF standard Helvetica fonts so text never renders as garbled glyphs.
 */
export function removeVietnameseTones(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

export const ROOM_IMAGES = [
  "/images/room-studio.jpg",
  "/images/room-loft.jpg",
  "/images/room-balcony.jpg",
  "/images/residence-exterior.jpg",
];

export function getRoomImage(roomId: number, imageUrl?: string | null): string {
  if (imageUrl && imageUrl.trim().length > 0) return imageUrl;
  const idx = Math.abs(roomId * 3 + Math.floor(roomId / 4)) % ROOM_IMAGES.length;
  return ROOM_IMAGES[idx];
}

export function getRoomGallery(roomId: number, imageUrl?: string | null): string[] {
  const primary = getRoomImage(roomId, imageUrl);
  const rest = ROOM_IMAGES.filter((img) => img !== primary);
  return [primary, ...rest];
}

export const ROOM_STATUS_META: Record<
  string,
  { label: string; color: string; bg: string; border: string; dot: string }
> = {
  AVAILABLE: {
    label: "Còn trống",
    color: "text-[#16A34A]",
    bg: "bg-[#F0FDF4]",
    border: "border-[#DCFCE7]",
    dot: "bg-[#22C55E]",
  },
  OCCUPIED: {
    label: "Đang thuê",
    color: "text-[#111111]",
    bg: "bg-[#F5F5F5]",
    border: "border-[#E5E5E5]",
    dot: "bg-[#111111]",
  },
  MAINTENANCE: {
    label: "Bảo trì",
    color: "text-[#B45309]",
    bg: "bg-[#FFFBEB]",
    border: "border-[#FEF3C7]",
    dot: "bg-[#D97706]",
  },
  RESERVED: {
    label: "Đã đặt cọc",
    color: "text-[#525252]",
    bg: "bg-[#F7F7F7]",
    border: "border-[#E5E5E5]",
    dot: "bg-[#737373]",
  },
};

export const INVOICE_STATUS_META: Record<
  string,
  { label: string; badge: string }
> = {
  PAID: { label: "Đã thanh toán", badge: "bg-[#F0FDF4] text-[#16A34A] border border-[#DCFCE7]" },
  PARTIAL: { label: "Thanh toán một phần", badge: "bg-[#FFFBEB] text-[#B45309] border border-[#FEF3C7]" },
  UNPAID: { label: "Chưa thanh toán", badge: "bg-[#F5F5F5] text-[#525252] border border-[#E5E5E5]" },
  OVERDUE: { label: "Quá hạn", badge: "bg-[#FEF2F2] text-[#DC2626] border border-[#FEE2E2]" },
};
