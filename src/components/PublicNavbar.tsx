"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X, LayoutDashboard } from "lucide-react";
import { useApp } from "@/context/AppContext";

interface PublicNavbarProps {
  variant?: "transparent" | "solid";
}

export function PublicNavbar({ variant = "solid" }: PublicNavbarProps) {
  const { session } = useApp();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDark = variant === "transparent";

  const leftLinks = [
    { label: "Phòng trọ", href: "/rooms?type=tro" },
    { label: "Căn hộ mini", href: "/rooms?type=studio" },
    { label: "Thủ Đức", href: "/rooms?district=Thủ+Đức" },
    { label: "Bình Thạnh", href: "/rooms?district=Bình+Thạnh" },
    { label: "Bản đồ", href: "/rooms?view=map" },
  ];

  return (
    <header
      className={`w-full z-30 transition-colors ${
        isDark
          ? "absolute top-0 left-0 right-0 text-white"
          : "sticky top-0 bg-white/95 backdrop-blur-sm border-b border-[#EBEBEB] text-[#111111]"
      }`}
    >
      <div className="max-w-[1360px] mx-auto px-5 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left Navigation Links (URBN style dropdowns) */}
        <nav className="hidden lg:flex items-center gap-6">
          {leftLinks.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`inline-flex items-center gap-1 text-[13px] font-medium transition-opacity ${
                isDark
                  ? "text-white/90 hover:text-white"
                  : pathname === "/rooms"
                  ? "text-[#111111] hover:opacity-70"
                  : "text-[#525252] hover:text-[#111111]"
              }`}
            >
              <span>{item.label}</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </Link>
          ))}
        </nav>

        {/* Mobile menu trigger */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className={`lg:hidden p-1.5 rounded-[6px] ${
            isDark ? "text-white hover:bg-white/10" : "text-[#111111] hover:bg-[#F5F5F5]"
          }`}
          aria-label="Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        {/* Centered Brand Wordmark (exact URBN style) */}
        <Link
          href="/"
          className={`text-[15px] font-bold tracking-[0.12em] uppercase ${
            isDark ? "text-white" : "text-[#111111]"
          }`}
        >
          TROSMART
        </Link>

        {/* Right Actions */}
        <div className="flex items-center gap-4 lg:gap-5">
          <Link
            href="/#promotions"
            className={`hidden md:inline-flex items-center text-[13px] font-medium transition-opacity ${
              isDark ? "text-white/90 hover:text-white" : "text-[#525252] hover:text-[#111111]"
            }`}
          >
            Bảng giá
          </Link>
          <Link
            href="/rooms"
            className={`hidden md:inline-flex items-center gap-1 text-[13px] font-medium transition-opacity ${
              isDark ? "text-white/90 hover:text-white" : "text-[#525252] hover:text-[#111111]"
            }`}
          >
            <span>Tiện ích</span>
            <ChevronDown className="w-3 h-3 opacity-60" />
          </Link>

          {session ? (
            <Link
              href="/dashboard"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[5px] text-[13px] font-medium transition-colors ${
                isDark
                  ? "bg-white text-[#111111] hover:bg-neutral-100"
                  : "bg-[#111111] text-white hover:bg-[#262626]"
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className={`px-3 py-1.5 rounded-[5px] text-[13px] font-medium transition-colors ${
                  isDark
                    ? "text-white hover:bg-white/15 border border-white/25"
                    : "text-[#111111] bg-white border border-[#E5E5E5] hover:bg-[#F7F7F7]"
                }`}
              >
                Đăng nhập
              </Link>
              <Link
                href="/login?mode=register"
                className={`px-3.5 py-1.5 rounded-[5px] text-[13px] font-medium transition-colors ${
                  isDark
                    ? "bg-white text-[#111111] hover:bg-neutral-100"
                    : "bg-[#111111] text-white hover:bg-[#262626]"
                }`}
              >
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="lg:hidden bg-white text-[#111111] border-b border-[#EBEBEB] px-5 py-4 space-y-2 shadow-lg">
          {leftLinks.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm font-medium text-[#111111] border-b border-[#F5F5F5] last:border-0"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
