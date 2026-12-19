"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  LayoutDashboard,
  Building2,
  PlusCircle,
  Heart,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

interface PublicNavbarProps {
  variant?: "transparent" | "solid";
}

export function PublicNavbar({ variant = "solid" }: PublicNavbarProps) {
  const { session } = useApp();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: "Cho thuê phòng trọ", href: "/?type=tro", active: pathname === "/" },
    { label: "Căn hộ mini / Studio", href: "/rooms?type=studio", active: false },
    { label: "TP. Thủ Đức", href: "/rooms?district=Thủ+Đức", active: false },
    { label: "Quận Bình Thạnh", href: "/rooms?district=Bình+Thạnh", active: false },
    { label: "Bản đồ & Bộ lọc", href: "/rooms?view=map", active: pathname === "/rooms" },
  ];

  // Use clean Batdongsan-style white sticky header across public pages
  const isLight = variant === "solid" || variant === "transparent";

  return (
    <header
      className={`w-full z-30 sticky top-0 border-b border-[#E5E5E5] shadow-[0_1px_3px_rgba(0,0,0,0.04)] ${
        isLight ? "bg-white text-[#2C2C2C]" : "bg-white text-[#2C2C2C]"
      }`}
    >
      <div className="max-w-[1240px] mx-auto px-4 lg:px-6 h-[68px] flex items-center justify-between gap-4">
        {/* Left: Logo + Navigation */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-[8px] bg-[#E03C31] text-white flex items-center justify-center shadow-xs">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <div className="text-[17px] font-extrabold tracking-tight text-[#2C2C2C]">
                Tro<span className="text-[#E03C31]">Smart</span>
              </div>
              <div className="text-[10px] text-[#737373] font-medium -mt-0.5">
                Phòng trọ & Căn hộ cho thuê
              </div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-5">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`relative py-5 text-[13.5px] font-semibold transition-colors ${
                  item.active
                    ? "text-[#E03C31]"
                    : "text-[#2C2C2C] hover:text-[#E03C31]"
                }`}
              >
                {item.label}
                {item.active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#E03C31] rounded-t-full" />
                )}
              </Link>
            ))}
          </nav>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/rooms?type=available"
            className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-[6px] text-[13px] font-medium text-[#505050] hover:bg-[#F5F5F5] transition-colors"
            title="Phòng còn trống"
          >
            <Heart className="w-4 h-4 text-[#E03C31]" />
            <span>Tin phòng trống</span>
          </Link>

          {session ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[6px] bg-[#E03C31] text-white text-[13px] font-semibold hover:bg-[#C62F25] transition-colors shadow-xs"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Quản lý ({session.user.role})</span>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-[6px] text-[13px] font-semibold text-[#2C2C2C] hover:bg-[#F5F5F5] transition-colors"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="hidden md:inline-flex items-center px-3.5 py-2 rounded-[6px] text-[13px] font-semibold text-[#2C2C2C] border border-[#CCCCCC] hover:bg-[#F7F7F7] transition-colors"
              >
                Đăng ký
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-[#E03C31] text-white text-[13px] font-semibold hover:bg-[#C62F25] transition-colors shadow-xs"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Đăng tin / Quản lý</span>
              </Link>
            </>
          )}

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-[6px] text-[#2C2C2C] hover:bg-[#F5F5F5]"
            aria-label="Mở menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-[#E5E5E5] px-4 py-3 space-y-1 shadow-lg">
          {navLinks.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block py-2.5 px-2 text-sm font-semibold text-[#2C2C2C] hover:text-[#E03C31] border-b border-[#F2F2F2] last:border-0"
            >
              {item.label}
            </Link>
          ))}
          {!session && (
            <div className="pt-2 flex gap-2">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2 rounded-[6px] border border-[#CCCCCC] text-xs font-semibold"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2 rounded-[6px] bg-[#E03C31] text-white text-xs font-semibold"
              >
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
