import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { ChatbotWidget } from "@/components/ChatbotWidget";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "TROSMART — Hệ thống Quản lý Nhà trọ & Căn hộ Thông minh",
  description:
    "Nền tảng tìm kiếm phòng trọ, đặt lịch xem phòng và quản lý vận hành nhà trọ tối giản chuẩn kiến trúc tích hợp SQLite WASM & AI.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={inter.variable}>
      <body className="font-sans min-h-screen bg-white text-[#111111]">
        <AppProvider>
          {children}
          <ChatbotWidget />
        </AppProvider>
      </body>
    </html>
  );
}
