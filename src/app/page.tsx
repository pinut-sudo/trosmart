"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  ArrowLeft,
  ArrowRight,
  Heart,
  ShieldCheck,
  Sparkles,
  QrCode,
  Zap,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { formatVND, getRoomImage, ROOM_STATUS_META } from "@/lib/utils";
import type { Room } from "@/lib/types";

export default function HomePage() {
  const { dbReady, refreshTick } = useApp();
  const router = useRouter();

  const [roomType, setRoomType] = useState("all");
  const [district, setDistrict] = useState("all");
  const [priceRange, setPriceRange] = useState("all");
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [favorites, setFavorites] = useState<number[]>([]);

  const { rooms, stats } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady()) {
      return {
        rooms: [] as Room[],
        stats: { total: 16, available: 4, occupied: 10, occupancyPct: 62.5 },
      };
    }
    const list = dbEngine.query<Room>(`
      SELECT r.*, p.name AS property_name, p.address AS property_address,
             p.district AS property_district, f.name AS floor_name, f.floor_number
      FROM rooms r
      JOIN properties p ON r.property_id = p.id
      JOIN floors f ON r.floor_id = f.id
      ORDER BY CASE WHEN r.status = 'AVAILABLE' THEN 0 ELSE 1 END, r.base_price ASC
    `);
    const total = list.length;
    const available = list.filter((r) => r.status === "AVAILABLE").length;
    const occupied = list.filter((r) => r.status === "OCCUPIED").length;
    const occupancyPct = total > 0 ? Math.round((occupied / total) * 1000) / 10 : 0;
    return { rooms: list, stats: { total, available, occupied, occupancyPct } };
  }, [dbReady, refreshTick]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (roomType !== "all") params.set("type", roomType);
    if (district !== "all") params.set("district", district);
    if (priceRange !== "all") params.set("price", priceRange);
    router.push(`/rooms${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const toggleFavorite = (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const featuredRooms = rooms.slice(carouselIdx, carouselIdx + 3);
  const canPrev = carouselIdx > 0;
  const canNext = carouselIdx + 3 < rooms.length;

  return (
    <div className="min-h-screen bg-white text-[#111111] flex flex-col">
      {/* FULL-BLEED DARK ARCHITECTURAL HERO (URBN Landing Page) */}
      <section className="relative w-full min-h-[540px] lg:min-h-[600px] flex flex-col justify-center overflow-hidden bg-[#111111]">
        <img
          src="/images/hero-architecture.jpg"
          alt="Kiến trúc nhà trọ hiện đại TroSmart"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/40 to-black/65" />

        <PublicNavbar variant="transparent" />

        <div className="relative z-10 max-w-[1060px] w-full mx-auto px-5 pt-20 pb-14 text-center">
          <h1 className="text-[30px] sm:text-[40px] lg:text-[46px] font-bold text-white tracking-[-0.03em] leading-[1.14]">
            Phòng trọ. Căn hộ. Hợp đồng. Thông minh.
          </h1>

          {/* URBN Translucent Dark Search Bar */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-8 max-w-[680px] mx-auto bg-black/55 backdrop-blur-md border border-white/15 rounded-[6px] p-1.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-1"
          >
            <div className="relative flex-1">
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="w-full bg-transparent text-white text-[13px] font-medium px-3.5 py-2.5 focus:outline-none cursor-pointer"
                aria-label="Loại phòng"
              >
                <option value="all" className="text-[#111111]">
                  Tất cả loại phòng
                </option>
                <option value="tro" className="text-[#111111]">
                  Phòng trọ tiêu chuẩn
                </option>
                <option value="studio" className="text-[#111111]">
                  Căn hộ Mini / Studio
                </option>
                <option value="available" className="text-[#111111]">
                  Chỉ phòng còn trống
                </option>
              </select>
            </div>

            <div className="hidden sm:block w-px h-6 bg-white/15" />

            <div className="relative flex-1">
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full bg-transparent text-white text-[13px] font-medium px-3.5 py-2.5 focus:outline-none cursor-pointer"
                aria-label="Khu vực"
              >
                <option value="all" className="text-[#111111]">
                  Tất cả khu vực
                </option>
                <option value="Thủ Đức" className="text-[#111111]">
                  TP. Thủ Đức
                </option>
                <option value="Bình Thạnh" className="text-[#111111]">
                  Quận Bình Thạnh
                </option>
              </select>
            </div>

            <div className="hidden sm:block w-px h-6 bg-white/15" />

            <div className="relative flex-1">
              <select
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value)}
                className="w-full bg-transparent text-white text-[13px] font-medium px-3.5 py-2.5 focus:outline-none cursor-pointer"
                aria-label="Mức giá"
              >
                <option value="all" className="text-[#111111]">
                  Mức giá
                </option>
                <option value="under35" className="text-[#111111]">
                  Dưới 3.5 triệu
                </option>
                <option value="35to50" className="text-[#111111]">
                  3.5 – 5.0 triệu
                </option>
                <option value="over50" className="text-[#111111]">
                  Trên 5.0 triệu
                </option>
              </select>
            </div>

            <button
              type="submit"
              className="px-7 py-2.5 bg-white text-[#111111] text-[13px] font-semibold rounded-[4px] hover:bg-neutral-100 transition-colors shrink-0"
            >
              Tìm kiếm
            </button>
          </form>

          {/* Subtle Location Tag (URBN style) */}
          <div className="mt-3 max-w-[680px] mx-auto flex items-center justify-between text-[12px] text-white/75 px-1">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              TP. Hồ Chí Minh, Việt Nam · {stats.available} phòng sẵn sàng nhận ngay
            </span>
            <Link href="/rooms" className="hover:text-white underline underline-offset-4">
              Xem bản đồ & bộ lọc →
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 2: PARTNER PROMOTIONS / SERVICE HIGHLIGHTS (4 crisp bordered cards) */}
      <section id="promotions" className="max-w-[1360px] w-full mx-auto px-5 lg:px-8 pt-14 pb-10">
        <h2 className="text-[20px] font-semibold text-[#111111] tracking-[-0.02em] mb-5">
          Ưu đãi & Tiêu chuẩn vận hành
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="border border-[#EBEBEB] rounded-[6px] p-5 flex flex-col justify-between min-h-[154px] bg-white hover:border-[#D4D4D4] transition-colors">
            <div>
              <div className="text-[14px] font-semibold text-[#111111]">Điện nước minh bạch</div>
              <p className="text-[12px] text-[#737373] mt-1 leading-relaxed">
                Đọc chỉ số công tơ bằng AI OCR và cảnh báo tăng đột biến trên 30%.
              </p>
            </div>
            <div className="mt-5 flex items-end justify-between">
              <div>
                <div className="text-[11px] text-[#8A8A8A]">Đơn giá từ</div>
                <div className="text-[20px] font-semibold text-[#111111] tabular-nums leading-tight">
                  3.500đ
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[12px] font-bold tracking-tight text-[#111111]">
                <Zap className="w-3.5 h-3.5" /> OCR·EVN
              </span>
            </div>
          </div>

          <div className="border border-[#EBEBEB] rounded-[6px] p-5 flex flex-col justify-between min-h-[154px] bg-white hover:border-[#D4D4D4] transition-colors">
            <div>
              <div className="text-[14px] font-semibold text-[#111111]">Ưu đãi hợp đồng dài hạn</div>
              <p className="text-[12px] text-[#737373] mt-1 leading-relaxed">
                Miễn phí giữ xe tháng đầu và ưu đãi đặt cọc cho sinh viên & nhân sự mới.
              </p>
            </div>
            <div className="mt-5 flex items-end justify-between">
              <div>
                <div className="text-[11px] text-[#8A8A8A]">Ưu đãi đặc biệt</div>
                <div className="text-[20px] font-semibold text-[#111111] tabular-nums leading-tight">
                  đến 5%
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[12px] font-bold tracking-wider uppercase text-[#111111]">
                <Sparkles className="w-3.5 h-3.5" /> TROSMART
              </span>
            </div>
          </div>

          <div className="border border-[#EBEBEB] rounded-[6px] p-5 flex flex-col justify-between min-h-[154px] bg-white hover:border-[#D4D4D4] transition-colors">
            <div>
              <div className="text-[14px] font-semibold text-[#111111]">Thanh toán đa kênh</div>
              <p className="text-[12px] text-[#737373] mt-1 leading-relaxed">
                Hóa đơn tự động kèm mã VietQR, MoMo, VNPay và xuất PDF tức thì.
              </p>
            </div>
            <div className="mt-5 flex items-end justify-between">
              <div>
                <div className="text-[11px] text-[#8A8A8A]">Phí giao dịch</div>
                <div className="text-[20px] font-semibold text-[#111111] tabular-nums leading-tight">
                  0.0%
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[12px] font-bold tracking-tight text-[#111111]">
                <QrCode className="w-3.5 h-3.5" /> VIETQR
              </span>
            </div>
          </div>

          <div className="border border-[#EBEBEB] rounded-[6px] p-5 flex flex-col justify-between min-h-[154px] bg-white hover:border-[#D4D4D4] transition-colors">
            <div>
              <div className="text-[14px] font-semibold text-[#111111]">An ninh & Vận hành 24/7</div>
              <p className="text-[12px] text-[#737373] mt-1 leading-relaxed">
                Ra vào vân tay, thẻ từ thông minh, báo sự cố trực tuyến trong 1 chạm.
              </p>
            </div>
            <div className="mt-5 flex items-end justify-between">
              <div>
                <div className="text-[11px] text-[#8A8A8A]">Tỷ lệ lấp đầy</div>
                <div className="text-[20px] font-semibold text-[#111111] tabular-nums leading-tight">
                  {stats.occupancyPct}%
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[12px] font-bold tracking-tight text-[#111111]">
                <ShieldCheck className="w-3.5 h-3.5" /> SMARTLOCK
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: POPULAR SEARCHES / FEATURED ROOMS (URBN 3-col photo strip with arrows) */}
      <section className="max-w-[1360px] w-full mx-auto px-5 lg:px-8 pt-4 pb-16">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-[20px] font-semibold text-[#111111] tracking-[-0.02em]">
              Tìm kiếm phổ biến
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/rooms"
              className="text-[13px] font-medium text-[#525252] hover:text-[#111111] transition-colors mr-2"
            >
              Xem tất cả ({stats.total})
            </Link>
            <button
              onClick={() => canPrev && setCarouselIdx((i) => Math.max(0, i - 1))}
              disabled={!canPrev}
              className="p-1.5 rounded-[5px] text-[#111111] hover:bg-[#F5F5F5] disabled:opacity-30 transition-colors"
              aria-label="Trước"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => canNext && setCarouselIdx((i) => i + 1)}
              disabled={!canNext}
              className="p-1.5 rounded-[5px] text-[#111111] hover:bg-[#F5F5F5] disabled:opacity-30 transition-colors"
              aria-label="Tiếp"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {featuredRooms.map((room) => {
            const meta = ROOM_STATUS_META[room.status] ?? ROOM_STATUS_META.AVAILABLE;
            const liked = favorites.includes(room.id);
            return (
              <Link
                key={room.id}
                href={`/rooms/${room.id}`}
                className="group block"
              >
                <div className="relative aspect-[16/10] w-full rounded-[6px] overflow-hidden bg-[#F5F5F5]">
                  <img
                    src={getRoomImage(room.id, room.image_url)}
                    alt={room.name}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-[4px] bg-white/95 backdrop-blur-xs text-[11px] font-medium text-[#111111] inline-flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </div>
                  <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded-[4px] bg-black/65 text-white text-[11px] font-medium tabular-nums">
                    {room.room_code}
                  </div>
                </div>

                {/* Borderless URBN Card Footer */}
                <div className="pt-3 flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[18px] font-semibold text-[#111111] tabular-nums tracking-[-0.01em]">
                      {formatVND(room.base_price)}
                      <span className="text-[12px] font-normal text-[#737373]">/tháng</span>
                    </div>
                    <div className="text-[12px] text-[#737373] mt-0.5">
                      {room.area_m2} m² · Tầng {room.floor_number ?? 1} · Tối đa {room.max_occupants} người ·{" "}
                      {room.property_district}
                    </div>
                  </div>
                  <button
                    onClick={(e) => toggleFavorite(e, room.id)}
                    className="p-1.5 rounded-full text-[#737373] hover:text-[#111111] transition-colors"
                    aria-label="Lưu phòng"
                  >
                    <Heart
                      className={`w-4 h-4 ${liked ? "fill-[#111111] text-[#111111]" : ""}`}
                    />
                  </button>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* MINIMALIST ARCHITECTURAL CTA STRIP FOR LANDLORDS */}
      <section className="border-t border-[#EBEBEB] bg-[#FAFAFA]">
        <div className="max-w-[1360px] mx-auto px-5 lg:px-8 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#737373]">
              Dành cho Chủ nhà trọ & Quản lý vận hành
            </div>
            <h3 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em] mt-1">
              Quản trị 14 phân hệ nghiệp vụ, AI OCR & SQL Studio trong một không gian tối giản.
            </h3>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link href="/rooms" className="urbn-btn-secondary">
              Khám phá phòng trống
            </Link>
            <Link href="/login" className="urbn-btn-primary">
              Đăng nhập Quản trị →
            </Link>
          </div>
        </div>
      </section>

      {/* MINIMALIST FOOTER */}
      <footer className="border-t border-[#EBEBEB] bg-white pb-14 sm:pb-6">
        <div className="max-w-[1360px] mx-auto px-5 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-[#737373]">
          <div className="flex items-center gap-3">
            <span className="font-bold tracking-[0.12em] uppercase text-[#111111]">TROSMART</span>
            <span>·</span>
            <span>Hệ thống Quản lý Nhà trọ Thông minh tích hợp SQL & AI</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/rooms" className="hover:text-[#111111]">
              Tìm phòng
            </Link>
            <Link href="/login" className="hover:text-[#111111]">
              Đăng nhập
            </Link>
            <Link href="/dashboard" className="hover:text-[#111111]">
              Bảng điều khiển
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
