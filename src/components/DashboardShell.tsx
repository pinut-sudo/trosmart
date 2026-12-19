"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  Building2,
  DoorOpen,
  Users,
  FileSignature,
  Wrench,
  Zap,
  Receipt,
  CreditCard,
  Wallet,
  AlertTriangle,
  Bell,
  BarChart3,
  Package,
  CalendarCheck,
  Sparkles,
  Database,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Home,
  Search,
  SlidersHorizontal,
  ChevronsUpDown,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { canAccessRoute } from "@/lib/auth/session";
import type { UserRole } from "@/lib/types";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  group: number;
  badge?: "unread";
}

const NAV_ITEMS: NavItem[] = [
  { label: "Tổng quan", href: "/dashboard", icon: LayoutGrid, roles: ["ADMIN", "LANDLORD", "TENANT"], group: 1 },
  { label: "Khu trọ & Tầng", href: "/dashboard/properties", icon: Building2, roles: ["ADMIN", "LANDLORD"], group: 1 },
  { label: "Phòng & Sơ đồ", href: "/dashboard/rooms", icon: DoorOpen, roles: ["ADMIN", "LANDLORD", "TENANT"], group: 1 },
  { label: "Người thuê", href: "/dashboard/tenants", icon: Users, roles: ["ADMIN", "LANDLORD"], group: 1 },
  { label: "Hợp đồng", href: "/dashboard/contracts", icon: FileSignature, roles: ["ADMIN", "LANDLORD", "TENANT"], group: 1 },

  { label: "Điện nước & OCR", href: "/dashboard/utilities", icon: Zap, roles: ["ADMIN", "LANDLORD", "TENANT"], group: 2 },
  { label: "Hóa đơn", href: "/dashboard/invoices", icon: Receipt, roles: ["ADMIN", "LANDLORD", "TENANT"], group: 2 },
  { label: "Thanh toán & Nợ", href: "/dashboard/payments", icon: CreditCard, roles: ["ADMIN", "LANDLORD", "TENANT"], group: 2 },
  { label: "Thu chi", href: "/dashboard/finance", icon: Wallet, roles: ["ADMIN", "LANDLORD"], group: 2 },
  { label: "Dịch vụ", href: "/dashboard/services", icon: Wrench, roles: ["ADMIN", "LANDLORD"], group: 2 },

  { label: "Sự cố & Sửa chữa", href: "/dashboard/maintenance", icon: AlertTriangle, roles: ["ADMIN", "LANDLORD", "TENANT"], group: 3 },
  { label: "Thông báo", href: "/dashboard/notifications", icon: Bell, roles: ["ADMIN", "LANDLORD", "TENANT"], group: 3, badge: "unread" },
  { label: "Tài sản & Bàn giao", href: "/dashboard/assets", icon: Package, roles: ["ADMIN", "LANDLORD", "TENANT"], group: 3 },
  { label: "Lịch xem phòng", href: "/dashboard/bookings", icon: CalendarCheck, roles: ["ADMIN", "LANDLORD"], group: 3 },

  { label: "Báo cáo & Dự báo AI", href: "/dashboard/reports", icon: BarChart3, roles: ["ADMIN", "LANDLORD"], group: 4 },
  { label: "Trợ lý AI (NL-SQL)", href: "/dashboard/ai-assistant", icon: Sparkles, roles: ["ADMIN", "LANDLORD"], group: 4 },
  { label: "SQL Studio & ERD", href: "/dashboard/sql-studio", icon: Database, roles: ["ADMIN", "LANDLORD"], group: 4 },
  { label: "Tài khoản & RBAC", href: "/dashboard/users", icon: ShieldCheck, roles: ["ADMIN"], group: 4 },
];

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Quản trị viên",
  LANDLORD: "Chủ nhà trọ",
  TENANT: "Người thuê trọ",
};

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { dbReady, dbError, session, authLoading, unreadCount, logout } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");

  useEffect(() => {
    if (!authLoading && !session) {
      router.replace("/login");
    }
  }, [authLoading, session, router]);

  if (dbError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-white">
        <div className="max-w-md w-full bg-white p-6 rounded-[6px] border border-[#EBEBEB] text-center">
          <h2 className="text-base font-semibold text-[#111111]">Lỗi khởi tạo Cơ sở dữ liệu</h2>
          <p className="text-sm text-[#737373] mt-2">{dbError}</p>
        </div>
      </div>
    );
  }

  if (!dbReady || authLoading || !session) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-white">
        <div className="w-7 h-7 border-2 border-[#E5E5E5] border-t-[#111111] rounded-full animate-spin" />
        <p className="text-xs text-[#737373] font-medium tracking-wide">
          Đang khởi tạo SQLite Engine & Phiên đăng nhập...
        </p>
      </div>
    );
  }

  const allowed = canAccessRoute(session.user.role, pathname);
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(session.user.role));
  const groups = Array.from(new Set(visibleItems.map((i) => i.group)));

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickSearch.trim()) return;
    router.push(`/dashboard/rooms?q=${encodeURIComponent(quickSearch.trim())}`);
  };

  return (
    <div className="min-h-screen flex bg-white text-[#111111]">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-30 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* URBN Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[236px] bg-white border-r border-[#EBEBEB] flex flex-col transition-transform duration-200 no-print ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 px-5 flex items-center justify-between">
          <Link
            href="/"
            className="text-[14px] font-bold tracking-[0.12em] uppercase text-[#111111]"
          >
            TROSMART
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded-[5px] text-[#737373] hover:bg-[#F5F5F5]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-2">
          {groups.map((grp, idx) => (
            <div
              key={grp}
              className={idx > 0 ? "mt-3 pt-3 border-t border-[#F0F0F0]" : ""}
            >
              <div className="space-y-0.5">
                {visibleItems
                  .filter((i) => i.group === grp)
                  .map((item) => {
                    const active = pathname === item.href;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center justify-between px-3 py-2 rounded-[6px] text-[13px] transition-colors ${
                          active
                            ? "bg-[#F5F5F5] text-[#111111] font-semibold"
                            : "text-[#525252] font-normal hover:bg-[#FAFAFA] hover:text-[#111111]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon
                            className={`w-[15px] h-[15px] shrink-0 ${
                              active ? "text-[#111111]" : "text-[#8A8A8A]"
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge === "unread" && unreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 text-[10px] font-semibold rounded-full bg-[#111111] text-white inline-flex items-center justify-center tabular-nums">
                            {unreadCount}
                          </span>
                        )}
                      </Link>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Workspace Switcher (URBN Omni Estate style) */}
        <div className="p-3 border-t border-[#EBEBEB]">
          <div className="px-2.5 py-2 rounded-[6px] bg-[#F7F7F7] border border-[#EBEBEB] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-full bg-[#111111] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                {session.user.full_name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-[12px] font-semibold text-[#111111] truncate">
                  {session.user.full_name}
                </div>
                <div className="text-[10px] text-[#737373] truncate">
                  {ROLE_LABELS[session.user.role]}
                </div>
              </div>
            </div>
            <ChevronsUpDown className="w-3.5 h-3.5 text-[#8A8A8A] shrink-0" />
          </div>

          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <Link
              href="/"
              className="flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-medium text-[#525252] bg-white border border-[#E5E5E5] rounded-[5px] hover:bg-[#F7F7F7] hover:text-[#111111] transition-colors"
            >
              <Home className="w-3 h-3" /> Trang chủ
            </Link>
            <button
              onClick={() => {
                logout();
                router.push("/login");
              }}
              className="flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-medium text-[#525252] bg-white border border-[#E5E5E5] rounded-[5px] hover:bg-[#FEF2F2] hover:text-[#DC2626] hover:border-[#FECACA] transition-colors"
            >
              <LogOut className="w-3 h-3" /> Đăng xuất
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-white">
        {/* Top Bar (URBN minimalist search + utility bar) */}
        <header className="h-14 bg-white border-b border-[#EBEBEB] px-4 lg:px-7 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-[6px] text-[#525252] hover:bg-[#F5F5F5]"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A8A8A] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Tìm kiếm phòng, khách thuê, hóa đơn..."
                className="w-full pl-6 pr-3 py-1.5 text-[13px] bg-transparent text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none"
              />
            </form>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-medium text-[#737373]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              SQLite 3NF Live
            </span>

            {session.user.role !== "TENANT" && (
              <>
                <Link
                  href="/dashboard/ai-assistant"
                  className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[5px] text-[12px] font-medium text-[#525252] hover:text-[#111111] hover:bg-[#F7F7F7] transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Trợ lý AI
                </Link>
                <Link
                  href="/dashboard/sql-studio"
                  className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[5px] text-[12px] font-medium text-[#525252] hover:text-[#111111] hover:bg-[#F7F7F7] transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  SQL Studio
                </Link>
              </>
            )}

            <Link
              href="/dashboard/notifications"
              className="relative p-1.5 rounded-[5px] text-[#525252] hover:text-[#111111] hover:bg-[#F7F7F7] transition-colors"
              aria-label="Thông báo"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#111111]" />
              )}
            </Link>

            <div
              className="w-7 h-7 rounded-full bg-[#111111] text-white text-[11px] font-semibold flex items-center justify-center select-none"
              title={session.user.full_name}
            >
              {session.user.full_name.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-7 pb-24 max-w-[1440px] w-full mx-auto">
          {allowed ? (
            children
          ) : (
            <div className="max-w-md mx-auto mt-16 bg-white rounded-[6px] border border-[#EBEBEB] p-8 text-center">
              <ShieldCheck className="w-10 h-10 text-[#111111] mx-auto mb-3" />
              <h2 className="text-lg font-semibold text-[#111111]">
                Không có quyền truy cập (403)
              </h2>
              <p className="text-sm text-[#737373] mt-2">
                Vai trò hiện tại của bạn là <strong>{ROLE_LABELS[session.user.role]}</strong> — không được phép truy cập phân hệ này theo chính sách RBAC.
              </p>
              <Link href="/dashboard" className="urbn-btn-primary mt-5">
                Quay lại Tổng quan
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
