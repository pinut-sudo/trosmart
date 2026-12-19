"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  MapPin,
  Heart,
  Phone,
  Camera,
  SlidersHorizontal,
  ShieldCheck,
  Sparkles,
  Database,
  Building2,
  CalendarCheck,
  CheckCircle2,
  RotateCcw,
  Users,
  Maximize2,
  ArrowUpRight,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { formatVND, getRoomGallery, ROOM_STATUS_META } from "@/lib/utils";
import type { Property, Room } from "@/lib/types";

type PriceBucket = "all" | "under35" | "35to45" | "45to55" | "over55";
type AreaBucket = "all" | "under23" | "23to28" | "over28";
type SortOption = "default" | "price_asc" | "price_desc" | "area_desc";

export default function HomePage() {
  const { dbReady, refreshTick } = useApp();

  const [keyword, setKeyword] = useState("");
  const [roomType, setRoomType] = useState<"all" | "tro" | "studio">("all");
  const [district, setDistrict] = useState("all");
  const [priceBucket, setPriceBucket] = useState<PriceBucket>("all");
  const [areaBucket, setAreaBucket] = useState<AreaBucket>("all");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [favorites, setFavorites] = useState<number[]>([]);
  const [revealedPhones, setRevealedPhones] = useState<number[]>([]);

  const { allRooms, properties } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady()) {
      return { allRooms: [] as Room[], properties: [] as Property[] };
    }
    const props = dbEngine.query<Property>("SELECT * FROM properties ORDER BY id ASC");
    const rms = dbEngine.query<Room>(`
      SELECT r.*, p.name AS property_name, p.address AS property_address,
             p.district AS property_district, p.electricity_price, p.water_price,
             f.name AS floor_name, f.floor_number
      FROM rooms r
      JOIN properties p ON r.property_id = p.id
      JOIN floors f ON r.floor_id = f.id
      ORDER BY CASE WHEN r.status = 'AVAILABLE' THEN 0 ELSE 1 END, r.base_price DESC
    `);
    return { allRooms: rms, properties: props };
  }, [dbReady, refreshTick]);

  const filteredRooms = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    const list = allRooms.filter((r) => {
      if (roomType === "tro" && r.property_id !== 1) return false;
      if (roomType === "studio" && r.property_id !== 2) return false;
      if (district !== "all" && !(r.property_district ?? "").includes(district)) return false;
      if (onlyAvailable && r.status !== "AVAILABLE") return false;

      if (priceBucket === "under35" && r.base_price >= 3500000) return false;
      if (priceBucket === "35to45" && (r.base_price < 3500000 || r.base_price > 4500000)) return false;
      if (priceBucket === "45to55" && (r.base_price < 4500000 || r.base_price > 5500000)) return false;
      if (priceBucket === "over55" && r.base_price <= 5500000) return false;

      if (areaBucket === "under23" && r.area_m2 >= 23) return false;
      if (areaBucket === "23to28" && (r.area_m2 < 23 || r.area_m2 > 28)) return false;
      if (areaBucket === "over28" && r.area_m2 <= 28) return false;

      if (kw) {
        const hay = `${r.room_code} ${r.name} ${r.property_name ?? ""} ${r.property_address ?? ""} ${r.property_district ?? ""} ${r.amenities} ${r.description}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    if (sortBy === "price_asc") list.sort((a, b) => a.base_price - b.base_price);
    else if (sortBy === "price_desc") list.sort((a, b) => b.base_price - a.base_price);
    else if (sortBy === "area_desc") list.sort((a, b) => b.area_m2 - a.area_m2);
    return list;
  }, [allRooms, keyword, roomType, district, priceBucket, areaBucket, onlyAvailable, sortBy]);

  const availableCount = useMemo(
    () => allRooms.filter((r) => r.status === "AVAILABLE").length,
    [allRooms]
  );

  const resetFilters = () => {
    setKeyword("");
    setRoomType("all");
    setDistrict("all");
    setPriceBucket("all");
    setAreaBucket("all");
    setOnlyAvailable(false);
    setSortBy("default");
  };

  const toggleFavorite = (id: number) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleRevealPhone = (id: number) => {
    setRevealedPhones((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const formatShortPrice = (vnd: number) => {
    const tr = vnd / 1000000;
    return `${tr.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} triệu/tháng`;
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-[#2C2C2C] flex flex-col">
      <PublicNavbar variant="solid" />

      {/* BATDONGSAN-STYLE HORIZONTAL SEARCH & FILTER BAR */}
      <section className="bg-white border-b border-[#E5E5E5] py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="max-w-[1240px] mx-auto px-4 lg:px-6 space-y-3">
          {/* Primary Search Row */}
          <div className="flex flex-col md:flex-row gap-2">
            {/* Category Tabs */}
            <div className="inline-flex rounded-[6px] border border-[#CCCCCC] overflow-hidden shrink-0 bg-[#F7F7F7]">
              {[
                { key: "all", label: "Tất cả" },
                { key: "tro", label: "Phòng trọ" },
                { key: "studio", label: "Căn hộ mini" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setRoomType(tab.key as "all" | "tro" | "studio")}
                  className={`px-3.5 py-2.5 text-[13px] font-semibold transition-colors ${
                    roomType === tab.key
                      ? "bg-[#2C2C2C] text-white"
                      : "text-[#505050] hover:bg-[#EBEBEB]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A8A8A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm nhanh theo quận, tên khu trọ, mã phòng (VD: A103, ban công, máy lạnh, thang máy)..."
                className="w-full h-[42px] pl-10 pr-4 text-[13.5px] rounded-[6px] border border-[#CCCCCC] bg-white focus:outline-none focus:border-[#2C2C2C]"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyAvailable(true)}
              className="h-[42px] px-6 rounded-[6px] bg-[#E03C31] hover:bg-[#C62F25] text-white text-[13.5px] font-semibold transition-colors shrink-0 inline-flex items-center justify-center gap-1.5"
            >
              <Search className="w-4 h-4" />
              Tìm phòng trống ({availableCount})
            </button>
          </div>

          {/* Secondary Quick Filter Chips */}
          <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
            <span className="inline-flex items-center gap-1 text-[#505050] font-semibold mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Lọc nhanh:
            </span>

            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="px-3 py-1.5 rounded-[5px] border border-[#D4D4D4] bg-white text-[#2C2C2C] font-medium focus:outline-none focus:border-[#2C2C2C]"
              aria-label="Khu vực"
            >
              <option value="all">Khu vực: TP. Hồ Chí Minh</option>
              <option value="Thủ Đức">TP. Thủ Đức</option>
              <option value="Bình Thạnh">Quận Bình Thạnh</option>
            </select>

            <select
              value={priceBucket}
              onChange={(e) => setPriceBucket(e.target.value as PriceBucket)}
              className="px-3 py-1.5 rounded-[5px] border border-[#D4D4D4] bg-white text-[#2C2C2C] font-medium focus:outline-none focus:border-[#2C2C2C]"
              aria-label="Mức giá"
            >
              <option value="all">Mức giá: Tất cả</option>
              <option value="under35">Dưới 3,5 triệu</option>
              <option value="35to45">3,5 – 4,5 triệu</option>
              <option value="45to55">4,5 – 5,5 triệu</option>
              <option value="over55">Trên 5,5 triệu</option>
            </select>

            <select
              value={areaBucket}
              onChange={(e) => setAreaBucket(e.target.value as AreaBucket)}
              className="px-3 py-1.5 rounded-[5px] border border-[#D4D4D4] bg-white text-[#2C2C2C] font-medium focus:outline-none focus:border-[#2C2C2C]"
              aria-label="Diện tích"
            >
              <option value="all">Diện tích: Tất cả</option>
              <option value="under23">Dưới 23 m²</option>
              <option value="23to28">23 – 28 m²</option>
              <option value="over28">Trên 28 m²</option>
            </select>

            <button
              type="button"
              onClick={() => setOnlyAvailable((v) => !v)}
              className={`px-3 py-1.5 rounded-[5px] border font-semibold transition-colors ${
                onlyAvailable
                  ? "bg-[#FFF0EF] border-[#E03C31] text-[#E03C31]"
                  : "bg-white border-[#D4D4D4] text-[#505050] hover:bg-[#F5F5F5]"
              }`}
            >
              ✓ Chỉ phòng còn trống
            </button>

            {(keyword || roomType !== "all" || district !== "all" || priceBucket !== "all" || areaBucket !== "all" || onlyAvailable) && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-2.5 py-1.5 rounded-[5px] text-[#737373] hover:text-[#E03C31] inline-flex items-center gap-1 font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Đặt lại
              </button>
            )}
          </div>
        </div>
      </section>

      {/* MAIN 2-COLUMN BATDONGSAN LISTING LAYOUT */}
      <main className="max-w-[1240px] w-full mx-auto px-4 lg:px-6 py-6 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT MAIN LISTING FEED (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            {/* Breadcrumb & Heading */}
            <div>
              <div className="text-[12px] text-[#737373] flex flex-wrap items-center gap-1.5">
                <span>Cho thuê</span>
                <span>/</span>
                <span>TP. Hồ Chí Minh</span>
                <span>/</span>
                <span className="text-[#2C2C2C] font-medium">
                  {district === "all" ? "Tất cả khu vực" : district}
                </span>
              </div>
              <h1 className="text-[22px] sm:text-[24px] font-bold text-[#2C2C2C] mt-1 tracking-tight">
                Cho thuê phòng trọ & căn hộ mini tại TP. Hồ Chí Minh
              </h1>
              <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-[13.5px] text-[#505050]">
                  Hiện có <strong className="text-[#2C2C2C]">{filteredRooms.length}</strong> tin phòng phù hợp (
                  <strong className="text-[#16A34A]">{availableCount} phòng trống</strong> sẵn sàng nhận ngay).
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-[#737373]">Sắp xếp:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="px-2.5 py-1.5 text-[12.5px] rounded-[5px] border border-[#D4D4D4] bg-white font-medium"
                    aria-label="Sắp xếp"
                  >
                    <option value="default">Tin nổi bật & Còn trống</option>
                    <option value="price_asc">Giá thấp đến cao</option>
                    <option value="price_desc">Giá cao đến thấp</option>
                    <option value="area_desc">Diện tích lớn đến bé</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Listing Cards */}
            {!dbReady ? (
              <div className="bg-white rounded-[8px] border border-[#E5E5E5] p-12 text-center text-sm text-[#737373]">
                Đang tải dữ liệu phòng trọ từ cơ sở dữ liệu SQL...
              </div>
            ) : filteredRooms.length === 0 ? (
              <div className="bg-white rounded-[8px] border border-[#E5E5E5] p-12 text-center space-y-3">
                <p className="text-sm font-semibold text-[#2C2C2C]">
                  Không tìm thấy phòng phù hợp với điều kiện lọc hiện tại.
                </p>
                <button
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-[6px] bg-[#E03C31] text-white text-xs font-semibold"
                >
                  Xem tất cả phòng
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRooms.map((room) => {
                  const gallery = getRoomGallery(room.id, room.image_url);
                  const isAvailable = room.status === "AVAILABLE";
                  const statusMeta = ROOM_STATUS_META[room.status] ?? ROOM_STATUS_META.AVAILABLE;
                  const pricePerM2 = Math.round(room.base_price / Math.max(room.area_m2, 1) / 1000);
                  const isFav = favorites.includes(room.id);
                  const isPhoneRevealed = revealedPhones.includes(room.id);

                  return (
                    <article
                      key={room.id}
                      className="bg-white rounded-[8px] border border-[#E5E5E5] overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_14px_rgba(0,0,0,0.08)] transition-shadow"
                    >
                      {/* Batdongsan VIP Multi-Photo Mosaic */}
                      <Link href={`/rooms/${room.id}`} className="block relative group overflow-hidden">
                        <div className="grid grid-cols-12 gap-[2px] h-[220px] sm:h-[250px] bg-[#EAEAEA] overflow-hidden">
                          <div className="col-span-8 h-full min-h-0 relative overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={gallery[0]}
                              alt={room.name}
                              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                            />
                          </div>
                          <div className="col-span-4 h-full min-h-0 grid grid-rows-2 gap-[2px]">
                            <div className="relative h-full min-h-0 overflow-hidden">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={gallery[1]}
                                alt={`${room.name} - góc 2`}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="relative h-full min-h-0 overflow-hidden">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={gallery[2]}
                                alt={`${room.name} - góc 3`}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-[4px] bg-black/70 text-white text-[11px] font-semibold inline-flex items-center gap-1">
                                <Camera className="w-3 h-3" /> {gallery.length}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Top-left Batdongsan ribbon badge */}
                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                          {isAvailable ? (
                            <span className="px-2.5 py-1 rounded-[4px] bg-[#E03C31] text-white text-[11px] font-bold tracking-wide uppercase shadow-xs">
                              VIP · CÒN TRỐNG
                            </span>
                          ) : (
                            <span className={`px-2.5 py-1 rounded-[4px] text-[11px] font-bold shadow-xs ${statusMeta.bg} ${statusMeta.color}`}>
                              {statusMeta.label}
                            </span>
                          )}
                          <span className="px-2 py-1 rounded-[4px] bg-black/70 text-white text-[11px] font-mono font-semibold">
                            {room.room_code}
                          </span>
                        </div>
                      </Link>

                      {/* Card Body */}
                      <div className="p-4 space-y-2.5">
                        <Link href={`/rooms/${room.id}`} className="block group">
                          <h2 className="text-[16px] font-bold text-[#2C2C2C] group-hover:text-[#E03C31] transition-colors leading-snug uppercase">
                            [{room.room_code}] {room.name} — {room.property_name}
                          </h2>
                        </Link>

                        {/* Signature Batdongsan Red Price + Metrics Strip */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14.5px]">
                          <span className="font-bold text-[#E03C31] text-[16px] tabular-nums">
                            {formatShortPrice(room.base_price)}
                          </span>
                          <span className="text-[#CCCCCC]">·</span>
                          <span className="font-bold text-[#2C2C2C] inline-flex items-center gap-1">
                            <Maximize2 className="w-3.5 h-3.5 text-[#737373]" />
                            {room.area_m2} m²
                          </span>
                          <span className="text-[#CCCCCC]">·</span>
                          <span className="text-[13px] text-[#737373] tabular-nums">
                            ~{pricePerM2} nghìn/m²
                          </span>
                          <span className="text-[#CCCCCC]">·</span>
                          <span className="text-[13px] text-[#505050] inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-[#737373]" />
                            Tối đa {room.max_occupants} người
                          </span>
                        </div>

                        {/* Location */}
                        <div className="text-[13px] text-[#505050] flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#E03C31] shrink-0" />
                          <span>
                            {room.property_address}, {room.property_district}, TP. Hồ Chí Minh ({room.floor_name})
                          </span>
                        </div>

                        {/* Description */}
                        <p className="text-[13px] text-[#666666] line-clamp-2 leading-relaxed">
                          {room.description} Điện {formatVND(room.electricity_price)}/kWh, nước{" "}
                          {formatVND(room.water_price)}/m³.
                        </p>

                        {/* Amenity Chips */}
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {room.amenities
                            .split(",")
                            .slice(0, 5)
                            .map((am) => (
                              <span
                                key={am}
                                className="px-2 py-0.5 rounded-[4px] bg-[#F5F5F5] border border-[#EAEAEA] text-[11.5px] text-[#505050]"
                              >
                                {am.trim()}
                              </span>
                            ))}
                        </div>

                        {/* Batdongsan Card Footer: Landlord + Phone + Book + Save */}
                        <div className="pt-3 mt-1 border-t border-[#F0F0F0] flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-[#2C2C2C] text-white text-xs font-bold flex items-center justify-center">
                              M
                            </div>
                            <div className="leading-tight">
                              <div className="text-[12.5px] font-semibold text-[#2C2C2C] flex items-center gap-1">
                                Nguyễn Văn Minh
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#009BA1]" />
                              </div>
                              <div className="text-[11px] text-[#8A8A8A]">Chủ nhà xác thực · Cập nhật hôm nay</div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleRevealPhone(room.id)}
                              className="px-3 py-1.5 rounded-[5px] bg-[#009BA1] hover:bg-[#008287] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              {isPhoneRevealed ? "0909 123 456" : "0909 123 *** · Hiện số"}
                            </button>

                            <Link
                              href={`/rooms/${room.id}`}
                              className="px-3 py-1.5 rounded-[5px] border border-[#E03C31] text-[#E03C31] hover:bg-[#FFF0EF] text-[12.5px] font-semibold inline-flex items-center gap-1 transition-colors"
                            >
                              <CalendarCheck className="w-3.5 h-3.5" />
                              {isAvailable ? "Đặt lịch xem" : "Xem chi tiết"}
                            </Link>

                            <button
                              type="button"
                              onClick={() => toggleFavorite(room.id)}
                              className={`p-1.5 rounded-[5px] border transition-colors ${
                                isFav
                                  ? "border-[#E03C31] bg-[#FFF0EF] text-[#E03C31]"
                                  : "border-[#D4D4D4] text-[#737373] hover:text-[#E03C31]"
                              }`}
                              aria-label="Lưu tin"
                            >
                              <Heart className={`w-4 h-4 ${isFav ? "fill-[#E03C31]" : ""}`} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT STICKY SIDEBAR (4 cols — Signature Batdongsan Sidebar Cards) */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-[84px]">
            {/* Filter by Price Range */}
            <div className="bg-white rounded-[8px] border border-[#E5E5E5] p-4">
              <h3 className="text-[14px] font-bold text-[#2C2C2C] pb-2.5 border-b border-[#F0F0F0]">
                Lọc theo khoảng giá
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-[13px]">
                {[
                  { k: "all", label: "Tất cả mức giá" },
                  { k: "under35", label: "Dưới 3,5 triệu/tháng" },
                  { k: "35to45", label: "3,5 – 4,5 triệu/tháng" },
                  { k: "45to55", label: "4,5 – 5,5 triệu/tháng" },
                  { k: "over55", label: "Trên 5,5 triệu/tháng" },
                ].map((item) => (
                  <li key={item.k}>
                    <button
                      type="button"
                      onClick={() => setPriceBucket(item.k as PriceBucket)}
                      className={`w-full text-left py-1 px-2 rounded-[4px] transition-colors flex items-center justify-between ${
                        priceBucket === item.k
                          ? "bg-[#FFF0EF] text-[#E03C31] font-semibold"
                          : "text-[#505050] hover:bg-[#F5F5F5] hover:text-[#E03C31]"
                      }`}
                    >
                      <span>{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Filter by Area */}
            <div className="bg-white rounded-[8px] border border-[#E5E5E5] p-4">
              <h3 className="text-[14px] font-bold text-[#2C2C2C] pb-2.5 border-b border-[#F0F0F0]">
                Lọc theo diện tích
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-[13px]">
                {[
                  { k: "all", label: "Tất cả diện tích" },
                  { k: "under23", label: "Dưới 23 m² (Phòng tiêu chuẩn)" },
                  { k: "23to28", label: "23 – 28 m² (Ban công / Gác lửng)" },
                  { k: "over28", label: "Trên 28 m² (Căn hộ Mini / Duplex)" },
                ].map((item) => (
                  <li key={item.k}>
                    <button
                      type="button"
                      onClick={() => setAreaBucket(item.k as AreaBucket)}
                      className={`w-full text-left py-1 px-2 rounded-[4px] transition-colors ${
                        areaBucket === item.k
                          ? "bg-[#FFF0EF] text-[#E03C31] font-semibold"
                          : "text-[#505050] hover:bg-[#F5F5F5] hover:text-[#E03C31]"
                      }`}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Properties Directory */}
            <div className="bg-white rounded-[8px] border border-[#E5E5E5] p-4">
              <h3 className="text-[14px] font-bold text-[#2C2C2C] pb-2.5 border-b border-[#F0F0F0] flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-[#E03C31]" /> Khu trọ & Tòa nhà nổi bật
              </h3>
              <div className="mt-3 space-y-2.5">
                {properties.map((p) => {
                  const total = allRooms.filter((r) => r.property_id === p.id).length;
                  const avail = allRooms.filter((r) => r.property_id === p.id && r.status === "AVAILABLE").length;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setDistrict(p.district.includes("Thủ Đức") ? "Thủ Đức" : "Bình Thạnh")}
                      className="w-full text-left p-3 rounded-[6px] border border-[#EBEBEB] hover:border-[#E03C31] transition-colors bg-[#FAFAFA]"
                    >
                      <div className="text-[13px] font-bold text-[#2C2C2C]">{p.name}</div>
                      <div className="text-[11.5px] text-[#737373] mt-0.5">{p.address}, {p.district}</div>
                      <div className="mt-2 flex items-center justify-between text-[11.5px]">
                        <span className="text-[#16A34A] font-semibold">{avail} phòng trống / {total} phòng</span>
                        <span className="text-[#505050]">Điện {formatVND(p.electricity_price)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Management & AI Quick Access Card */}
            <div className="bg-gradient-to-br from-[#2C2C2C] to-[#1A1A1A] text-white rounded-[8px] p-5 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E03C31] text-[11px] font-bold">
                <Sparkles className="w-3 h-3" /> Hệ thống Quản lý TroSmart
              </div>
              <h3 className="text-[16px] font-bold leading-snug">
                Dành cho Chủ trọ, Người thuê & Giảng viên chấm bài
              </h3>
              <p className="text-[12px] text-neutral-300 leading-relaxed">
                Trải nghiệm đủ 14 phân hệ nghiệp vụ, sơ đồ phòng theo tầng, AI OCR đọc đồng hồ, Trợ lý AI NL-SQL và SQL Studio (SQLite + MS SQL Server Local).
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/login"
                  className="py-2 px-3 rounded-[5px] bg-[#E03C31] hover:bg-[#C62F25] text-white text-[12px] font-semibold text-center inline-flex items-center justify-center gap-1"
                >
                  Đăng nhập Demo <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/dashboard/sql-studio"
                  className="py-2 px-3 rounded-[5px] bg-white/10 hover:bg-white/20 text-white text-[12px] font-semibold text-center inline-flex items-center justify-center gap-1"
                >
                  <Database className="w-3.5 h-3.5" /> SQL Studio
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-[#E5E5E5] py-7 mt-8">
        <div className="max-w-[1240px] mx-auto px-4 lg:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12.5px] text-[#737373]">
          <div className="flex items-center gap-2 font-semibold text-[#2C2C2C]">
            <ShieldCheck className="w-4 h-4 text-[#E03C31]" />
            TroSmart — Nền tảng Cho thuê & Quản lý Nhà trọ Thông minh (SQL + AI)
          </div>
          <div className="flex items-center gap-4">
            <Link href="/rooms" className="hover:text-[#E03C31]">Bản đồ phòng</Link>
            <Link href="/login" className="hover:text-[#E03C31]">Đăng nhập</Link>
            <Link href="/dashboard" className="hover:text-[#E03C31]">Bảng điều khiển</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
