"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Heart,
  Share2,
  MapPin,
  ArrowLeft,
  ArrowRight,
  Check,
  Sparkles,
  Wifi,
  Wind,
  Shield,
  Sun,
  Calendar,
  Images,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { PublicNavbar } from "@/components/PublicNavbar";
import { Modal } from "@/components/Modal";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { formatVND, getRoomGallery, ROOM_STATUS_META } from "@/lib/utils";
import { bookingSchema } from "@/lib/validation/schemas";
import type { Room, ServiceItem } from "@/lib/types";

export default function RoomDetailPage() {
  const params = useParams();
  const roomId = Number(params?.id ?? 0);
  const { dbReady, refreshTick } = useApp();

  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [floorPlanTab, setFloorPlanTab] = useState<0 | 1>(0);
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [showCostModal, setShowCostModal] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showEstimateDetail, setShowEstimateDetail] = useState(false);

  // Cost estimator inputs
  const [estElec, setEstElec] = useState(110);
  const [estWater, setEstWater] = useState(8);

  // Booking form state
  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  const [preferredDate, setPreferredDate] = useState("2026-12-21");
  const [preferredTime, setPreferredTime] = useState("10:00");
  const [message, setMessage] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState(false);

  const { room, services, rules } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady() || !roomId) {
      return { room: null as Room | null, services: [] as ServiceItem[], rules: "" };
    }
    const r = dbEngine.queryOne<Room & { property_rules?: string }>(
      `SELECT r.*, p.name AS property_name, p.address AS property_address,
              p.district AS property_district, p.electricity_price, p.water_price,
              p.rules AS property_rules, f.name AS floor_name, f.floor_number
       FROM rooms r
       JOIN properties p ON r.property_id = p.id
       JOIN floors f ON r.floor_id = f.id
       WHERE r.id = ?`,
      [roomId]
    );
    if (!r) return { room: null, services: [], rules: "" };
    const svcs = dbEngine.query<ServiceItem>(
      "SELECT * FROM services WHERE property_id = ? AND is_active = 1",
      [r.property_id]
    );
    return { room: r, services: svcs, rules: r.property_rules ?? "" };
  }, [dbReady, roomId, refreshTick]);

  const estimateSeries = useMemo(() => {
    const base = room?.base_price ?? 3500000;
    return [
      { period: "2022", price: Math.round(base * 0.84) },
      { period: "2023", price: Math.round(base * 0.89) },
      { period: "2024", price: Math.round(base * 0.94) },
      { period: "2025", price: Math.round(base * 0.98) },
      { period: "2026", price: base },
      { period: "2027*", price: Math.round(base * 1.05) },
    ];
  }, [room]);

  if (!dbReady) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-xs text-[#737373]">
        Đang tải thông tin phòng...
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-white">
        <PublicNavbar variant="solid" />
        <div className="max-w-lg mx-auto py-24 text-center px-5">
          <h1 className="text-xl font-semibold text-[#111111]">Không tìm thấy phòng</h1>
          <p className="text-sm text-[#737373] mt-2">
            Phòng bạn yêu cầu không tồn tại hoặc đã bị gỡ bỏ.
          </p>
          <Link href="/rooms" className="urbn-btn-primary mt-6">
            Quay lại danh sách phòng
          </Link>
        </div>
      </div>
    );
  }

  const gallery = getRoomGallery(room.id, room.image_url);
  const meta = ROOM_STATUS_META[room.status] ?? ROOM_STATUS_META.AVAILABLE;
  const amenityList = room.amenities
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const fixedServicesTotal = services
    .filter((s) => s.pricing_type !== "PER_UNIT")
    .reduce((acc, s) => acc + s.unit_price, 0);

  const estimatedMonthlyTotal =
    room.base_price +
    estElec * (room.electricity_price ?? 3500) +
    estWater * (room.water_price ?? 18000) +
    fixedServicesTotal;

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError("");
    const parsed = bookingSchema.safeParse({
      room_id: room.id,
      visitor_name: visitorName,
      visitor_phone: visitorPhone,
      visitor_email: visitorEmail,
      preferred_date: preferredDate,
      preferred_time: preferredTime,
      message,
    });
    if (!parsed.success) {
      setBookingError(parsed.error.issues[0]?.message ?? "Dữ liệu chưa hợp lệ");
      return;
    }

    await dbEngine.execute(
      `INSERT INTO viewing_bookings (room_id, visitor_name, visitor_phone, visitor_email, preferred_date, preferred_time, message, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING')`,
      [
        room.id,
        parsed.data.visitor_name,
        parsed.data.visitor_phone,
        parsed.data.visitor_email,
        parsed.data.preferred_date,
        parsed.data.preferred_time,
        parsed.data.message,
      ]
    );
    await dbEngine.execute(
      `INSERT INTO notifications (sender_id, target_role, target_user_id, property_id, type, title, content, is_read)
       VALUES (NULL, 'LANDLORD', 2, ?, 'BOOKING', ?, ?, 0)`,
      [
        room.property_id,
        `Lịch xem phòng mới: ${room.room_code}`,
        `${parsed.data.visitor_name} (${parsed.data.visitor_phone}) hẹn xem phòng ${room.room_code} lúc ${parsed.data.preferred_time} ngày ${parsed.data.preferred_date}.`,
      ]
    );
    setBookingSuccess(true);
  };

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      <PublicNavbar variant="solid" />

      <div className="max-w-[1280px] mx-auto px-5 lg:px-8 pt-6 pb-20">
        {/* Back Breadcrumb */}
        <div className="mb-4 flex items-center justify-between text-[12px] text-[#737373]">
          <Link href="/rooms" className="inline-flex items-center gap-1.5 hover:text-[#111111]">
            <ArrowLeft className="w-3.5 h-3.5" /> Quay lại danh sách phòng
          </Link>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#111111]">
            <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
            {room.room_code} · {meta.label}
          </span>
        </div>

        {/* ASYMMETRIC BENTO PHOTO GALLERY (Exact URBN Property Detail Layout) */}
        <section id="photos" className="relative grid grid-cols-1 md:grid-cols-12 gap-2 md:h-[420px] overflow-hidden rounded-[6px]">
          <div className="md:col-span-6 h-[240px] md:h-full min-h-0 rounded-[6px] overflow-hidden bg-[#F5F5F5]">
            <img
              src={gallery[0]}
              alt={room.name}
              className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500 cursor-pointer"
              onClick={() => setShowAllPhotos(true)}
            />
          </div>
          <div className="hidden md:grid md:col-span-3 grid-rows-2 gap-2 h-full min-h-0">
            <div className="min-h-0 h-full rounded-[6px] overflow-hidden bg-[#F5F5F5]">
              <img
                src={gallery[1]}
                alt={`${room.name} góc 2`}
                className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500 cursor-pointer"
                onClick={() => setShowAllPhotos(true)}
              />
            </div>
            <div className="min-h-0 h-full rounded-[6px] overflow-hidden bg-[#F5F5F5]">
              <img
                src={gallery[2]}
                alt={`${room.name} góc 3`}
                className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500 cursor-pointer"
                onClick={() => setShowAllPhotos(true)}
              />
            </div>
          </div>
          <div className="hidden md:block md:col-span-3 h-full min-h-0 rounded-[6px] overflow-hidden bg-[#F5F5F5] relative">
            <img
              src={gallery[3]}
              alt={`${room.name} ngoại thất`}
              className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500 cursor-pointer"
              onClick={() => setShowAllPhotos(true)}
            />
          </div>

          <button
            onClick={() => setShowAllPhotos(true)}
            className="absolute bottom-3 right-3 px-3.5 py-2 rounded-[5px] bg-black/75 backdrop-blur-sm text-white text-[12px] font-medium hover:bg-black inline-flex items-center gap-2 transition-colors"
          >
            <Images className="w-3.5 h-3.5" />
            <span>Xem tất cả ảnh</span>
            <span className="text-white/70 tabular-nums">{gallery.length}</span>
          </button>
        </section>

        {/* UTILITY ROW BELOW GALLERY */}
        <div className="mt-3.5 pb-6 border-b border-[#EBEBEB] flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div className="flex items-center gap-5">
            <button
              onClick={() => setSaved((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[#525252] hover:text-[#111111] transition-colors"
            >
              <Heart className={`w-4 h-4 ${saved ? "fill-[#111111] text-[#111111]" : ""}`} />
              <span>{saved ? "Đã lưu" : "Lưu phòng"}</span>
            </button>
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 text-[#525252] hover:text-[#111111] transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>{copied ? "Đã sao chép link" : "Chia sẻ"}</span>
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5 text-[#525252]">
            <MapPin className="w-4 h-4 text-[#111111]" />
            <span>
              {room.property_address}, {room.property_district}, TP. Hồ Chí Minh
            </span>
          </div>
        </div>

        {/* SPLIT PRICE & SPECS CONTENT */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* LEFT STICKY COLUMN (URBN Price + Agency Card + Anchor Jump List) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
            <div>
              <div className="text-[34px] font-bold text-[#111111] tracking-[-0.03em] tabular-nums leading-none">
                {formatVND(room.base_price)}
              </div>
              <div className="text-[12px] text-[#737373] mt-1.5">Giá thuê cố định hàng tháng</div>
              <button
                onClick={() => setShowCostModal(true)}
                className="mt-2.5 text-[13px] font-medium text-[#111111] underline underline-offset-4 hover:opacity-70"
              >
                Dự tính tổng chi phí điện nước
              </button>
            </div>

            {/* Agency / Landlord Contact Card */}
            <div className="border border-[#EBEBEB] rounded-[6px] p-4 flex items-center justify-between gap-3 bg-white">
              <div className="min-w-0">
                <div className="text-[11px] text-[#8A8A8A]">Đơn vị vận hành</div>
                <div className="text-[14px] font-semibold text-[#111111] truncate mt-0.5">
                  {room.property_name}
                </div>
                <div className="text-[11px] text-[#737373]">Quản lý: Nguyễn Văn Minh</div>
              </div>
              <button
                onClick={() => {
                  setBookingSuccess(false);
                  setShowBookingModal(true);
                }}
                className="urbn-btn-primary text-[12px] px-3.5 py-2 shrink-0"
              >
                Đặt lịch xem
              </button>
            </div>

            {/* Vertical Section-Jump Anchor List (URBN Style) */}
            <nav className="hidden lg:block pt-4 border-t border-[#F0F0F0] space-y-2 text-[13px]">
              {[
                { href: "#photos", label: "Hình ảnh thực tế" },
                { href: "#description", label: "Mô tả & Tiện ích" },
                { href: "#house-plan", label: "Sơ đồ mặt bằng" },
                { href: "#smart-estimate", label: "Định giá thông minh" },
                { href: "#rules", label: "Nội quy & Dịch vụ" },
              ].map((link, i) => (
                <a
                  key={link.href}
                  href={link.href}
                  className={`block py-0.5 transition-colors ${
                    i === 2
                      ? "font-semibold text-[#111111]"
                      : "text-[#737373] hover:text-[#111111]"
                  }`}
                >
                  {i === 2 ? `→ ${link.label}` : link.label}
                </a>
              ))}
            </nav>
          </aside>

          {/* RIGHT CONTENT COLUMN */}
          <div className="lg:col-span-8 space-y-12">
            {/* Key Metrics Strip */}
            <section id="description">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pb-6 border-b border-[#EBEBEB]">
                <div>
                  <div className="text-[26px] font-semibold text-[#111111] tabular-nums">
                    {room.area_m2} <span className="text-[14px] font-normal text-[#737373]">m²</span>
                  </div>
                  <div className="text-[12px] text-[#8A8A8A]">Diện tích sàn</div>
                </div>
                <div>
                  <div className="text-[26px] font-semibold text-[#111111] tabular-nums">
                    {room.floor_number ?? 1}
                  </div>
                  <div className="text-[12px] text-[#8A8A8A]">Vị trí tầng</div>
                </div>
                <div>
                  <div className="text-[26px] font-semibold text-[#111111] tabular-nums">
                    {room.max_occupants}
                  </div>
                  <div className="text-[12px] text-[#8A8A8A]">Số người tối đa</div>
                </div>
                <div>
                  <div className="text-[26px] font-semibold text-[#111111] tabular-nums">
                    {formatVND(room.electricity_price ?? 3500)}
                  </div>
                  <div className="text-[12px] text-[#8A8A8A]">Giá điện / kWh</div>
                </div>
              </div>

              {/* Icon Feature Badges (URBN Lake view / Mountain view style) */}
              <div className="mt-5 flex flex-wrap gap-3">
                {amenityList.map((item, idx) => {
                  const Icon = [Wind, Wifi, Shield, Sun][idx % 4];
                  return (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#111111] px-2.5 py-1 rounded-[4px] bg-[#F7F7F7] border border-[#EBEBEB]"
                    >
                      <Icon className="w-3.5 h-3.5 text-[#525252]" />
                      {item}
                    </span>
                  );
                })}
              </div>

              <div className="mt-6">
                <h1 className="text-[20px] font-semibold text-[#111111] tracking-[-0.02em]">
                  {room.name}
                </h1>
                <p className="text-[14px] text-[#525252] leading-relaxed mt-2">
                  {room.description} Nằm trong hệ thống {room.property_name} tại{" "}
                  {room.property_address}, {room.property_district}. Toàn bộ chỉ số điện nước được
                  số hóa bằng công nghệ AI OCR, hợp đồng điện tử minh bạch và hỗ trợ xử lý sự cố
                  trong 24 giờ.
                </p>
              </div>
            </section>

            {/* HOUSE PLAN / CAD FLOORPLAN SECTION (Exact URBN Monochrome Floor Plan) */}
            <section id="house-plan" className="pt-8 border-t border-[#EBEBEB]">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-[18px] font-semibold text-[#111111] tracking-[-0.01em]">
                  Sơ đồ mặt bằng
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setFloorPlanTab(0)}
                    className={`p-1.5 rounded-[4px] ${
                      floorPlanTab === 0
                        ? "text-[#111111] bg-[#F5F5F5]"
                        : "text-[#A3A3A3] hover:text-[#111111]"
                    }`}
                    aria-label="Mặt bằng phòng"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setFloorPlanTab(1)}
                    className={`p-1.5 rounded-[4px] ${
                      floorPlanTab === 1
                        ? "text-[#111111] bg-[#F5F5F5]"
                        : "text-[#A3A3A3] hover:text-[#111111]"
                    }`}
                    aria-label="Sơ đồ tầng"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* CAD Plan 1: Room Architectural Layout */}
                <div
                  onClick={() => setFloorPlanTab(0)}
                  className={`border rounded-[6px] p-5 cursor-pointer transition-colors ${
                    floorPlanTab === 0 ? "border-[#111111]" : "border-[#EBEBEB]"
                  }`}
                >
                  <svg viewBox="0 0 320 190" className="w-full h-44">
                    <rect
                      x="20"
                      y="15"
                      width="280"
                      height="155"
                      fill="none"
                      stroke="#111111"
                      strokeWidth="2"
                    />
                    {/* Bathroom partition */}
                    <rect
                      x="20"
                      y="15"
                      width="85"
                      height="75"
                      fill="#FAFAFA"
                      stroke="#525252"
                      strokeWidth="1.2"
                    />
                    <text x="62" y="55" textAnchor="middle" fill="#737373" fontSize="9">
                      WC · 4.5m²
                    </text>
                    {/* Kitchenette */}
                    <rect
                      x="20"
                      y="90"
                      width="85"
                      height="80"
                      fill="none"
                      stroke="#A3A3A3"
                      strokeDasharray="3 3"
                    />
                    <text x="62" y="132" textAnchor="middle" fill="#737373" fontSize="9">
                      Kệ bếp · Bàn ăn
                    </text>
                    {/* Living & Sleeping area */}
                    <rect
                      x="135"
                      y="32"
                      width="90"
                      height="64"
                      fill="none"
                      stroke="#737373"
                      strokeWidth="1"
                    />
                    <line x1="135" y1="50" x2="225" y2="50" stroke="#A3A3A3" strokeWidth="1" />
                    <text x="180" y="75" textAnchor="middle" fill="#525252" fontSize="9">
                      Giường 1m6
                    </text>
                    {/* Study desk */}
                    <rect
                      x="135"
                      y="135"
                      width="75"
                      height="24"
                      fill="none"
                      stroke="#737373"
                      strokeWidth="1"
                    />
                    <text x="172" y="150" textAnchor="middle" fill="#737373" fontSize="8">
                      Bàn làm việc
                    </text>
                    {/* Balcony */}
                    <rect
                      x="255"
                      y="15"
                      width="45"
                      height="155"
                      fill="#F7F7F7"
                      stroke="#525252"
                      strokeWidth="1"
                    />
                    <text
                      x="278"
                      y="95"
                      textAnchor="middle"
                      fill="#525252"
                      fontSize="9"
                      transform="rotate(-90 278 95)"
                    >
                      Ban công / Cửa sổ
                    </text>
                  </svg>
                  <div className="mt-2 flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[#111111]">
                      Mặt bằng phòng {room.room_code}
                    </span>
                    <span className="text-[#8A8A8A] tabular-nums">{room.area_m2} m²</span>
                  </div>
                </div>

                {/* CAD Plan 2: Floor Corridor Layout */}
                <div
                  onClick={() => setFloorPlanTab(1)}
                  className={`border rounded-[6px] p-5 cursor-pointer transition-colors ${
                    floorPlanTab === 1 ? "border-[#111111]" : "border-[#EBEBEB]"
                  }`}
                >
                  <svg viewBox="0 0 320 190" className="w-full h-44">
                    <rect
                      x="20"
                      y="15"
                      width="280"
                      height="155"
                      fill="none"
                      stroke="#111111"
                      strokeWidth="1.5"
                    />
                    {/* Corridor */}
                    <rect x="20" y="78" width="280" height="30" fill="#F5F5F5" stroke="#D4D4D4" />
                    <text x="160" y="96" textAnchor="middle" fill="#8A8A8A" fontSize="9">
                      Hành lang chung · Camera 24/7
                    </text>
                    {/* Top units */}
                    <rect x="20" y="15" width="93" height="63" fill="none" stroke="#A3A3A3" />
                    <rect
                      x="113"
                      y="15"
                      width="94"
                      height="63"
                      fill="#111111"
                      fillOpacity="0.08"
                      stroke="#111111"
                      strokeWidth="1.5"
                    />
                    <text x="160" y="50" textAnchor="middle" fill="#111111" fontSize="10" fontWeight="600">
                      {room.room_code}
                    </text>
                    <rect x="207" y="15" width="93" height="63" fill="none" stroke="#A3A3A3" />
                    {/* Bottom units + Stairs */}
                    <rect x="20" y="108" width="93" height="62" fill="none" stroke="#A3A3A3" />
                    <rect x="113" y="108" width="94" height="62" fill="none" stroke="#A3A3A3" />
                    <rect x="207" y="108" width="93" height="62" fill="#FAFAFA" stroke="#737373" />
                    <text x="253" y="142" textAnchor="middle" fill="#737373" fontSize="9">
                      Cầu thang / Thang máy
                    </text>
                  </svg>
                  <div className="mt-2 flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[#111111]">
                      Vị trí trên {room.floor_name ?? `Tầng ${room.floor_number ?? 1}`}
                    </span>
                    <span className="text-[#8A8A8A]">4 phòng / tầng</span>
                  </div>
                </div>
              </div>
            </section>

            {/* SMART ESTIMATE SECTION (Exact URBN Chart + Floating Green Bar Popover Card) */}
            <section id="smart-estimate" className="pt-8 border-t border-[#EBEBEB]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-[18px] font-semibold text-[#111111] tracking-[-0.01em] inline-flex items-center gap-1.5">
                    Định giá thông minh AI
                    <Sparkles className="w-4 h-4 text-[#16A34A]" />
                  </h2>
                  <p className="text-[12px] text-[#737373] mt-0.5">
                    Phân tích xu hướng giá thuê khu vực {room.property_district} theo dữ liệu thực tế
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-[18px] font-semibold text-[#111111] tabular-nums">
                    {formatVND(room.base_price)}
                  </div>
                  <div className="text-[11px] font-medium text-[#16A34A]">
                    ↗ Tốt hơn 4.2% thị trường
                  </div>
                </div>
              </div>

              <div className="relative grid grid-cols-1 md:grid-cols-12 gap-5 items-center border border-[#EBEBEB] rounded-[6px] p-5 bg-white">
                {/* Multi-year Valuation Line Chart */}
                <div className="md:col-span-7 h-[210px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={estimateSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" vertical={false} />
                      <XAxis
                        dataKey="period"
                        tick={{ fontSize: 11, fill: "#8A8A8A" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(v) => `${(v / 1000000).toFixed(1)}tr`}
                        tick={{ fontSize: 11, fill: "#8A8A8A" }}
                        axisLine={false}
                        tickLine={false}
                        width={42}
                      />
                      <Tooltip
                        formatter={(value: unknown) => [formatVND(Number(value)), "Giá thị trường"]}
                        contentStyle={{
                          borderRadius: 6,
                          border: "1px solid #EBEBEB",
                          fontSize: 12,
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="price"
                        stroke="#111111"
                        strokeWidth={1.8}
                        dot={{ r: 3, fill: "#111111" }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Elevated URBN Popover Card with Green Range Slider */}
                <div className="md:col-span-5 bg-white border border-[#EBEBEB] rounded-[6px] p-4 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.08)]">
                  <div className="flex items-center justify-between text-[11px] text-[#8A8A8A] mb-1.5">
                    <span>Giá thấp</span>
                    <span>Giá cao</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#EBEBEB] rounded-full relative overflow-hidden">
                    <div className="absolute left-[22%] w-[44%] h-full bg-[#22C55E] rounded-full" />
                  </div>
                  <div className="text-center text-[14px] font-semibold text-[#111111] tabular-nums mt-2.5">
                    {formatVND(Math.round(room.base_price * 0.92))} –{" "}
                    {formatVND(Math.round(room.base_price * 1.1))}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#F0F0F0]">
                    <div className="text-[12px] font-semibold text-[#111111] mb-2">
                      Yếu tố ảnh hưởng giá
                    </div>
                    <ul className="space-y-1.5 text-[12px] text-[#525252]">
                      <li className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                        <span>Khu vực {room.property_district} kết nối nhanh trung tâm</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                        <span>Đầy đủ nội thất & an ninh vân tay 24/7</span>
                      </li>
                    </ul>
                  </div>

                  <button
                    onClick={() => setShowEstimateDetail((v) => !v)}
                    className="w-full urbn-btn-primary text-[12px] py-2 mt-4"
                  >
                    {showEstimateDetail ? "Ẩn chi tiết định giá" : "Chi tiết định giá"}
                  </button>
                  {showEstimateDetail && (
                    <div className="mt-3 text-[11px] text-[#737373] bg-[#FAFAFA] p-2.5 rounded-[4px] border border-[#EBEBEB]">
                      Đơn giá trung bình: <strong>{formatVND(Math.round(room.base_price / room.area_m2))}/m²</strong>.
                      Đã bao gồm hỗ trợ quản lý AI & hóa đơn minh bạch.
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* RULES & SERVICES */}
            <section id="rules" className="pt-8 border-t border-[#EBEBEB] grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-[#EBEBEB] rounded-[6px] p-5">
                <h3 className="text-[15px] font-semibold text-[#111111] mb-3">Bảng giá dịch vụ</h3>
                <div className="space-y-2.5 text-[13px]">
                  {services.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between py-1.5 border-b border-[#F5F5F5] last:border-0"
                    >
                      <span className="text-[#525252]">{s.name}</span>
                      <span className="font-medium text-[#111111] tabular-nums">
                        {formatVND(s.unit_price)} / {s.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-[#EBEBEB] rounded-[6px] p-5">
                <h3 className="text-[15px] font-semibold text-[#111111] mb-3">Nội quy khu trọ</h3>
                <div className="text-[13px] text-[#525252] leading-relaxed whitespace-pre-line">
                  {(rules || "Tuân thủ giờ giấc sinh hoạt chung và thanh toán tiền phòng đúng hạn.").replace(/\\n/g, "\n")}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* MODAL: VIEW ALL PHOTOS */}
      <Modal
        open={showAllPhotos}
        onClose={() => setShowAllPhotos(false)}
        title={`Thư viện ảnh — ${room.name}`}
        maxWidth="2xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {gallery.map((src, i) => (
            <div key={src} className="aspect-[4/3] rounded-[6px] overflow-hidden bg-[#F5F5F5]">
              <img src={src} alt={`Ảnh ${i + 1}`} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      </Modal>

      {/* MODAL: COST ESTIMATOR */}
      <Modal
        open={showCostModal}
        onClose={() => setShowCostModal(false)}
        title="Dự tính tổng chi phí hàng tháng"
        subtitle={`${room.room_code} · ${room.property_name}`}
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="urbn-label">Số điện dự kiến (kWh)</label>
              <input
                type="number"
                min={0}
                value={estElec}
                onChange={(e) => setEstElec(Math.max(0, Number(e.target.value)))}
                className="urbn-input tabular-nums"
              />
            </div>
            <div>
              <label className="urbn-label">Số nước dự kiến (m³)</label>
              <input
                type="number"
                min={0}
                value={estWater}
                onChange={(e) => setEstWater(Math.max(0, Number(e.target.value)))}
                className="urbn-input tabular-nums"
              />
            </div>
          </div>

          <div className="border border-[#EBEBEB] rounded-[6px] p-4 space-y-2 text-[13px] bg-[#FAFAFA]">
            <div className="flex justify-between">
              <span className="text-[#737373]">Tiền thuê phòng</span>
              <span className="font-medium tabular-nums">{formatVND(room.base_price)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#737373]">
                Tiền điện ({estElec} kWh × {formatVND(room.electricity_price ?? 3500)})
              </span>
              <span className="font-medium tabular-nums">
                {formatVND(estElec * (room.electricity_price ?? 3500))}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#737373]">
                Tiền nước ({estWater} m³ × {formatVND(room.water_price ?? 18000)})
              </span>
              <span className="font-medium tabular-nums">
                {formatVND(estWater * (room.water_price ?? 18000))}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#737373]">Dịch vụ cố định (WiFi, xe, vệ sinh)</span>
              <span className="font-medium tabular-nums">{formatVND(fixedServicesTotal)}</span>
            </div>
            <div className="pt-2 mt-2 border-t border-[#E5E5E5] flex justify-between text-[15px] font-semibold text-[#111111]">
              <span>Tổng dự kiến / tháng</span>
              <span className="tabular-nums">{formatVND(estimatedMonthlyTotal)}</span>
            </div>
          </div>
        </div>
      </Modal>

      {/* MODAL: BOOK VIEWING */}
      <Modal
        open={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        title={`Đặt lịch xem phòng ${room.room_code}`}
        subtitle={`${room.property_name} · ${formatVND(room.base_price)}/tháng`}
        maxWidth="md"
      >
        {bookingSuccess ? (
          <div className="text-center py-6 space-y-3">
            <div className="w-11 h-11 rounded-full bg-[#F0FDF4] text-[#16A34A] flex items-center justify-center mx-auto">
              <Check className="w-5 h-5" />
            </div>
            <h4 className="text-base font-semibold text-[#111111]">Đặt lịch thành công!</h4>
            <p className="text-xs text-[#737373] leading-relaxed">
              Yêu cầu xem phòng {room.room_code} vào lúc {preferredTime} ngày {preferredDate} đã
              được lưu vào hệ thống SQLite. Quản lý sẽ liên hệ xác nhận sớm nhất.
            </p>
            <button
              onClick={() => setShowBookingModal(false)}
              className="urbn-btn-primary text-xs mt-2"
            >
              Đóng cửa sổ
            </button>
          </div>
        ) : (
          <form onSubmit={handleBookingSubmit} className="space-y-3.5">
            {bookingError && (
              <div className="p-3 rounded-[5px] bg-[#FEF2F2] border border-[#FEE2E2] text-xs text-[#DC2626]">
                {bookingError}
              </div>
            )}
            <div>
              <label className="urbn-label">Họ và tên *</label>
              <input
                type="text"
                required
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                placeholder="Nguyễn Minh Khôi"
                className="urbn-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="urbn-label">Số điện thoại *</label>
                <input
                  type="tel"
                  required
                  value={visitorPhone}
                  onChange={(e) => setVisitorPhone(e.target.value)}
                  placeholder="0901234567"
                  className="urbn-input"
                />
              </div>
              <div>
                <label className="urbn-label">Email</label>
                <input
                  type="email"
                  value={visitorEmail}
                  onChange={(e) => setVisitorEmail(e.target.value)}
                  placeholder="email@gmail.com"
                  className="urbn-input"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="urbn-label">Ngày hẹn *</label>
                <input
                  type="date"
                  required
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="urbn-input"
                />
              </div>
              <div>
                <label className="urbn-label">Khung giờ *</label>
                <input
                  type="time"
                  required
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="urbn-input"
                />
              </div>
            </div>
            <div>
              <label className="urbn-label">Ghi chú thêm</label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ví dụ: Dự kiến dọn vào đầu tháng, cần chỗ để 2 xe máy..."
                className="urbn-input"
              />
            </div>
            <button type="submit" className="w-full urbn-btn-primary py-2.5">
              <Calendar className="w-4 h-4" /> Xác nhận đặt lịch xem phòng
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
