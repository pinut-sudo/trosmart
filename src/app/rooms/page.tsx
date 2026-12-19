"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  MapPin,
  Heart,
  LayoutGrid,
  List,
  Map as MapIcon,
  ChevronDown,
  Check,
  X,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { formatVND, getRoomImage, ROOM_STATUS_META } from "@/lib/utils";
import type { Property, Room } from "@/lib/types";

const HISTOGRAM_BINS = [
  12, 18, 25, 32, 40, 52, 68, 82, 95, 100, 92, 85, 76, 65, 58, 48, 42, 34, 28, 22, 16, 10,
];

function RoomsSearchContent() {
  const { dbReady, refreshTick } = useApp();
  const searchParams = useSearchParams();

  const initialType = searchParams.get("type") ?? "all";
  const initialDistrict = searchParams.get("district") ?? "";
  const initialPrice = searchParams.get("price") ?? "all";
  const initialView = (searchParams.get("view") as "grid" | "list" | "map") ?? "grid";

  const [mode, setMode] = useState<"rent" | "studio" | "all">(
    initialType === "studio" ? "studio" : initialType === "tro" ? "rent" : "all"
  );
  const [onlyAvailable, setOnlyAvailable] = useState(initialType === "available");
  const [selectedProps, setSelectedProps] = useState<number[]>([]);
  const [districtFilter, setDistrictFilter] = useState(initialDistrict);
  const [amenityBalcony, setAmenityBalcony] = useState(false);
  const [amenityFull, setAmenityFull] = useState(false);

  const [minPrice, setMinPrice] = useState(
    initialPrice === "35to50" ? 3500000 : initialPrice === "over50" ? 5000000 : 0
  );
  const [maxPrice, setMaxPrice] = useState(
    initialPrice === "under35" ? 3500000 : initialPrice === "35to50" ? 5000000 : 6500000
  );
  const [minArea, setMinArea] = useState(15);
  const [maxArea, setMaxArea] = useState(40);
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc" | "area_desc">("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list" | "map">(initialView);
  const [mapExpanded, setMapExpanded] = useState(initialView === "map");
  const [favorites, setFavorites] = useState<number[]>([]);

  const { allRooms, properties } = useMemo(() => {
    if (!dbReady || !dbEngine.isReady()) {
      return { allRooms: [] as Room[], properties: [] as Property[] };
    }
    const props = dbEngine.query<Property>("SELECT * FROM properties ORDER BY id ASC");
    const rms = dbEngine.query<Room>(`
      SELECT r.*, p.name AS property_name, p.address AS property_address,
             p.district AS property_district, f.name AS floor_name, f.floor_number
      FROM rooms r
      JOIN properties p ON r.property_id = p.id
      JOIN floors f ON r.floor_id = f.id
      ORDER BY r.id DESC
    `);
    return { allRooms: rms, properties: props };
  }, [dbReady, refreshTick]);

  const filteredRooms = useMemo(() => {
    const list = allRooms.filter((r) => {
      if (mode === "rent" && r.property_id !== 1) return false;
      if (mode === "studio" && r.property_id !== 2) return false;
      if (onlyAvailable && r.status !== "AVAILABLE") return false;
      if (selectedProps.length > 0 && !selectedProps.includes(r.property_id)) return false;
      if (districtFilter && !(r.property_district ?? "").toLowerCase().includes(districtFilter.toLowerCase())) {
        return false;
      }
      if (amenityBalcony && !r.amenities.toLowerCase().includes("ban công")) return false;
      if (
        amenityFull &&
        !r.amenities.toLowerCase().includes("tủ lạnh") &&
        !r.amenities.toLowerCase().includes("full")
      ) {
        return false;
      }
      if (r.base_price < minPrice || r.base_price > maxPrice) return false;
      if (r.area_m2 < minArea || r.area_m2 > maxArea) return false;
      return true;
    });

    if (sortBy === "price_asc") list.sort((a, b) => a.base_price - b.base_price);
    else if (sortBy === "price_desc") list.sort((a, b) => b.base_price - a.base_price);
    else if (sortBy === "area_desc") list.sort((a, b) => b.area_m2 - a.area_m2);
    else list.sort((a, b) => (a.status === "AVAILABLE" ? -1 : 1) - (b.status === "AVAILABLE" ? -1 : 1));

    return list;
  }, [
    allRooms,
    mode,
    onlyAvailable,
    selectedProps,
    districtFilter,
    amenityBalcony,
    amenityFull,
    minPrice,
    maxPrice,
    minArea,
    maxArea,
    sortBy,
  ]);

  const toggleProp = (id: number) => {
    setSelectedProps((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleFav = (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const resetFilters = () => {
    setMode("all");
    setOnlyAvailable(false);
    setSelectedProps([]);
    setDistrictFilter("");
    setAmenityBalcony(false);
    setAmenityFull(false);
    setMinPrice(0);
    setMaxPrice(6500000);
    setMinArea(15);
    setMaxArea(40);
  };

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      <PublicNavbar variant="solid" />

      <div className="max-w-[1360px] mx-auto px-5 lg:px-8 py-6 flex flex-col lg:flex-row gap-8">
        {/* LEFT SIDEBAR FILTER (Exact URBN Search Sidebar) */}
        <aside className="w-full lg:w-[252px] shrink-0 space-y-6">
          {/* Segmented Mode Switcher (Buy / Sell / Rent -> Tất cả / Phòng trọ / Căn hộ) */}
          <div className="grid grid-cols-3 border border-[#EBEBEB] rounded-[6px] p-0.5 bg-white">
            {[
              { id: "all", label: "Tất cả" },
              { id: "rent", label: "Phòng trọ" },
              { id: "studio", label: "Căn hộ" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setMode(tab.id as "all" | "rent" | "studio")}
                className={`py-2 text-[12px] font-medium rounded-[4px] transition-colors ${
                  mode === tab.id
                    ? "bg-[#111111] text-white"
                    : "text-[#525252] hover:text-[#111111]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Real Estate / Property Type Checkboxes */}
          <div>
            <div className="text-[13px] font-semibold text-[#111111] mb-3">
              Loại hình & Khu trọ
            </div>
            <div className="space-y-2.5">
              {properties.map((p) => {
                const checked = selectedProps.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className="flex items-center gap-2.5 text-[13px] text-[#3F3F46] cursor-pointer select-none"
                  >
                    <button
                      type="button"
                      onClick={() => toggleProp(p.id)}
                      className={`w-4 h-4 rounded-[3px] border flex items-center justify-center transition-colors shrink-0 ${
                        checked
                          ? "bg-[#111111] border-[#111111] text-white"
                          : "bg-white border-[#D4D4D4]"
                      }`}
                    >
                      {checked && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>
                    <span className="truncate">{p.name}</span>
                  </label>
                );
              })}

              <label className="flex items-center gap-2.5 text-[13px] text-[#3F3F46] cursor-pointer select-none pt-1">
                <button
                  type="button"
                  onClick={() => setOnlyAvailable((v) => !v)}
                  className={`w-4 h-4 rounded-[3px] border flex items-center justify-center transition-colors shrink-0 ${
                    onlyAvailable
                      ? "bg-[#111111] border-[#111111] text-white"
                      : "bg-white border-[#D4D4D4]"
                  }`}
                >
                  {onlyAvailable && <Check className="w-3 h-3 stroke-[3]" />}
                </button>
                <span>Chỉ hiện phòng còn trống</span>
              </label>

              <label className="flex items-center gap-2.5 text-[13px] text-[#3F3F46] cursor-pointer select-none">
                <button
                  type="button"
                  onClick={() => setAmenityBalcony((v) => !v)}
                  className={`w-4 h-4 rounded-[3px] border flex items-center justify-center transition-colors shrink-0 ${
                    amenityBalcony
                      ? "bg-[#111111] border-[#111111] text-white"
                      : "bg-white border-[#D4D4D4]"
                  }`}
                >
                  {amenityBalcony && <Check className="w-3 h-3 stroke-[3]" />}
                </button>
                <span>Có ban công riêng</span>
              </label>

              <label className="flex items-center gap-2.5 text-[13px] text-[#3F3F46] cursor-pointer select-none">
                <button
                  type="button"
                  onClick={() => setAmenityFull((v) => !v)}
                  className={`w-4 h-4 rounded-[3px] border flex items-center justify-center transition-colors shrink-0 ${
                    amenityFull
                      ? "bg-[#111111] border-[#111111] text-white"
                      : "bg-white border-[#D4D4D4]"
                  }`}
                >
                  {amenityFull && <Check className="w-3 h-3 stroke-[3]" />}
                </button>
                <span>Full nội thất & Tủ lạnh</span>
              </label>
            </div>
          </div>

          {/* URBN Price Range with Interactive Distribution Histogram */}
          <div>
            <div className="text-[13px] font-semibold text-[#111111] mb-3">Khoảng giá thuê</div>

            {/* Histogram Bars */}
            <div className="h-12 flex items-end gap-[2px] mb-2 px-0.5">
              {HISTOGRAM_BINS.map((height, idx) => {
                const binPrice = (idx / (HISTOGRAM_BINS.length - 1)) * 6500000;
                const inRange = binPrice >= minPrice && binPrice <= maxPrice;
                return (
                  <div
                    key={idx}
                    style={{ height: `${height}%` }}
                    className={`flex-1 rounded-t-[1px] transition-colors ${
                      inRange ? "bg-[#1A1A1A]" : "bg-[#E5E5E5]"
                    }`}
                  />
                );
              })}
            </div>

            {/* Dual Range Slider */}
            <div className="space-y-2 mb-3">
              <input
                type="range"
                min={0}
                max={6500000}
                step={250000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Math.max(Number(e.target.value), minPrice + 500000))}
                className="w-full accent-[#111111] h-1 bg-[#E5E5E5] rounded-lg cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-[#8A8A8A] mb-1">Tối thiểu</label>
                <input
                  type="number"
                  step={500000}
                  value={minPrice}
                  onChange={(e) => setMinPrice(Math.max(0, Number(e.target.value)))}
                  className="urbn-input text-[12px] py-1.5 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#8A8A8A] mb-1">Tối đa</label>
                <input
                  type="number"
                  step={500000}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Math.max(minPrice, Number(e.target.value)))}
                  className="urbn-input text-[12px] py-1.5 tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Floor Area Range */}
          <div>
            <div className="text-[13px] font-semibold text-[#111111] mb-2.5">Diện tích sàn (m²)</div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-[#8A8A8A] mb-1">Tối thiểu</label>
                <input
                  type="number"
                  value={minArea}
                  onChange={(e) => setMinArea(Math.max(0, Number(e.target.value)))}
                  className="urbn-input text-[12px] py-1.5 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#8A8A8A] mb-1">Tối đa</label>
                <input
                  type="number"
                  value={maxArea}
                  onChange={(e) => setMaxArea(Math.max(minArea, Number(e.target.value)))}
                  className="urbn-input text-[12px] py-1.5 tabular-nums"
                />
              </div>
            </div>
          </div>

          {(districtFilter || selectedProps.length > 0 || onlyAvailable || amenityBalcony || amenityFull) && (
            <button
              onClick={resetFilters}
              className="w-full urbn-btn-secondary text-[12px] py-2"
            >
              <X className="w-3.5 h-3.5" /> Đặt lại bộ lọc
            </button>
          )}
        </aside>

        {/* RIGHT CONTENT: MONOCHROME MAP BANNER + SORT + 3-COLUMN CARDS */}
        <div className="flex-1 min-w-0">
          {/* Monochrome Vector Map Banner (URBN Benevento style) */}
          <div
            className={`relative w-full rounded-[6px] border border-[#EBEBEB] bg-[#F4F4F4] overflow-hidden transition-all duration-300 ${
              mapExpanded ? "h-[360px]" : "h-[168px]"
            }`}
          >
            {/* Minimalist Architectural Monochrome Map SVG */}
            <svg
              viewBox="0 0 900 260"
              className="w-full h-full object-cover opacity-80"
              preserveAspectRatio="xMidYMid slice"
            >
              <rect width="900" height="260" fill="#F3F3F3" />
              {/* Arterial roads */}
              <path
                d="M0 180 Q220 140 420 165 T900 110"
                stroke="#FFFFFF"
                strokeWidth="12"
                fill="none"
              />
              <path
                d="M120 0 L240 260 M460 0 L390 260 M680 0 L750 260"
                stroke="#FFFFFF"
                strokeWidth="8"
                fill="none"
              />
              <path
                d="M0 75 Q300 95 600 60 T900 90"
                stroke="#FFFFFF"
                strokeWidth="6"
                fill="none"
              />
              {/* City blocks */}
              <g fill="#E6E6E6">
                <rect x="60" y="30" width="55" height="32" rx="2" />
                <rect x="160" y="95" width="70" height="45" rx="2" />
                <rect x="270" y="45" width="90" height="42" rx="2" />
                <rect x="490" y="80" width="85" height="52" rx="2" />
                <rect x="600" y="135" width="75" height="48" rx="2" />
                <rect x="740" y="40" width="95" height="45" rx="2" />
                <rect x="310" y="175" width="95" height="42" rx="2" />
              </g>
              {/* River accent */}
              <path
                d="M520 0 C540 90 500 160 560 260"
                stroke="#E2E5E9"
                strokeWidth="22"
                fill="none"
              />
              <text x="415" y="132" fill="#8A8A8A" fontSize="13" fontWeight="600" letterSpacing="1">
                TP. HỒ CHÍ MINH
              </text>
              <text x="295" y="64" fill="#A3A3A3" fontSize="10">
                Quận Bình Thạnh
              </text>
              <text x="645" y="102" fill="#A3A3A3" fontSize="10">
                TP. Thủ Đức · Làng ĐHQG
              </text>
            </svg>

            {/* Interactive Map Markers */}
            <button
              onClick={() => setDistrictFilter(districtFilter === "Bình Thạnh" ? "" : "Bình Thạnh")}
              className={`absolute top-[42%] left-[26%] -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-[4px] text-[11px] font-semibold shadow-sm transition-colors ${
                districtFilter === "Bình Thạnh"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] border border-[#E5E5E5] hover:bg-[#111111] hover:text-white"
              }`}
            >
              Sunrise Bình Thạnh · 5.2tr+
            </button>

            <button
              onClick={() => setDistrictFilter(districtFilter === "Thủ Đức" ? "" : "Thủ Đức")}
              className={`absolute top-[52%] left-[72%] -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-[4px] text-[11px] font-semibold shadow-sm transition-colors ${
                districtFilter === "Thủ Đức"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] border border-[#E5E5E5] hover:bg-[#111111] hover:text-white"
              }`}
            >
              Nhà Trọ Xanh Thủ Đức · 3.0tr+
            </button>

            {/* Floating Top-Left Location Pill */}
            <div className="absolute top-3 left-3 bg-white border border-[#EBEBEB] rounded-[5px] px-3 py-1.5 text-[12px] font-medium text-[#111111] inline-flex items-center gap-1.5 shadow-xs">
              <MapPin className="w-3.5 h-3.5 text-[#111111]" />
              <span>{districtFilter ? `${districtFilter}, TP.HCM` : "TP. Hồ Chí Minh, Việt Nam"}</span>
            </div>

            {/* Bottom-Left Solid Black Show on Map Button */}
            <button
              onClick={() => setMapExpanded((v) => !v)}
              className="absolute bottom-3 left-3 px-3.5 py-2 rounded-[5px] bg-[#111111] text-white text-[12px] font-medium hover:bg-[#262626] transition-colors"
            >
              {mapExpanded ? "Thu gọn bản đồ" : "Xem trên bản đồ"}
            </button>
          </div>

          {/* Sort & View Switcher Row */}
          <div className="mt-5 mb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-[13px]">
              <span className="text-[#737373]">Sắp xếp:</span>
              <div className="relative inline-flex items-center">
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as "newest" | "price_asc" | "price_desc" | "area_desc")
                  }
                  className="no-native-arrow appearance-none bg-transparent font-semibold text-[#111111] pr-5 focus:outline-none cursor-pointer"
                >
                  <option value="newest">Phòng trống ưu tiên</option>
                  <option value="price_asc">Giá thấp đến cao</option>
                  <option value="price_desc">Giá cao đến thấp</option>
                  <option value="area_desc">Diện tích lớn nhất</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#737373] absolute right-0 pointer-events-none" />
              </div>
              <span className="text-[#A3A3A3] ml-2">({filteredRooms.length} kết quả)</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setViewMode("list");
                  setMapExpanded(false);
                }}
                className={`p-1.5 rounded-[4px] transition-colors ${
                  viewMode === "list"
                    ? "bg-[#F5F5F5] text-[#111111]"
                    : "text-[#A3A3A3] hover:text-[#111111]"
                }`}
                aria-label="Danh sách"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setViewMode("grid");
                  setMapExpanded(false);
                }}
                className={`p-1.5 rounded-[4px] transition-colors ${
                  viewMode === "grid"
                    ? "bg-[#F5F5F5] text-[#111111]"
                    : "text-[#A3A3A3] hover:text-[#111111]"
                }`}
                aria-label="Lưới"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setViewMode("map");
                  setMapExpanded(true);
                }}
                className={`p-1.5 rounded-[4px] transition-colors ${
                  viewMode === "map"
                    ? "bg-[#F5F5F5] text-[#111111]"
                    : "text-[#A3A3A3] hover:text-[#111111]"
                }`}
                aria-label="Bản đồ"
              >
                <MapIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* PROPERTY CARDS GRID (URBN Borderless 3-column layout) */}
          {filteredRooms.length === 0 ? (
            <div className="border border-[#EBEBEB] rounded-[6px] p-12 text-center">
              <div className="text-sm font-medium text-[#111111]">
                Không tìm thấy phòng phù hợp với tiêu chí lọc.
              </div>
              <button onClick={resetFilters} className="urbn-btn-secondary mt-4 text-xs">
                Xóa bộ lọc
              </button>
            </div>
          ) : viewMode === "list" ? (
            <div className="space-y-4">
              {filteredRooms.map((room) => {
                const meta = ROOM_STATUS_META[room.status] ?? ROOM_STATUS_META.AVAILABLE;
                return (
                  <Link
                    key={room.id}
                    href={`/rooms/${room.id}`}
                    className="group flex flex-col sm:flex-row gap-4 border border-[#EBEBEB] rounded-[6px] p-3 hover:border-[#111111] transition-colors"
                  >
                    <div className="w-full sm:w-56 aspect-[16/10] rounded-[4px] overflow-hidden bg-[#F5F5F5] shrink-0">
                      <img
                        src={getRoomImage(room.id, room.image_url)}
                        alt={room.name}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="flex-1 flex flex-col justify-between py-1">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[18px] font-semibold text-[#111111] tabular-nums">
                            {formatVND(room.base_price)}
                            <span className="text-xs font-normal text-[#737373]">/tháng</span>
                          </span>
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-[4px] border ${meta.bg} ${meta.color} ${meta.border}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <div className="text-[14px] font-medium text-[#111111] mt-1">
                          {room.name} ({room.room_code})
                        </div>
                        <div className="text-[12px] text-[#737373] mt-1">
                          {room.area_m2} m² · Tầng {room.floor_number ?? 1} · Tối đa {room.max_occupants} người ·{" "}
                          {room.property_name}
                        </div>
                      </div>
                      <div className="text-[12px] text-[#737373] truncate mt-2">
                        {room.amenities}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-7">
              {filteredRooms.map((room) => {
                const meta = ROOM_STATUS_META[room.status] ?? ROOM_STATUS_META.AVAILABLE;
                const liked = favorites.includes(room.id);
                return (
                  <Link key={room.id} href={`/rooms/${room.id}`} className="group block">
                    <div className="relative aspect-[16/10] rounded-[6px] overflow-hidden bg-[#F5F5F5]">
                      <img
                        src={getRoomImage(room.id, room.image_url)}
                        alt={room.name}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-[4px] bg-white/95 text-[11px] font-medium text-[#111111] inline-flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                        {meta.label}
                      </span>
                    </div>

                    <div className="pt-2.5 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[17px] font-semibold text-[#111111] tabular-nums tracking-[-0.01em]">
                          {formatVND(room.base_price)}
                        </div>
                        <div className="text-[12px] text-[#737373] truncate mt-0.5">
                          {room.room_code} · {room.area_m2} m² · {room.max_occupants} người ·{" "}
                          {room.property_district}
                        </div>
                      </div>
                      <button
                        onClick={(e) => toggleFav(e, room.id)}
                        className="p-1 text-[#737373] hover:text-[#111111] transition-colors shrink-0"
                        aria-label="Yêu thích"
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
          )}
        </div>
      </div>
    </div>
  );
}

export default function RoomsSearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center text-xs text-[#737373]">
          Đang tải danh sách phòng...
        </div>
      }
    >
      <RoomsSearchContent />
    </Suspense>
  );
}
