"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: "md" | "lg" | "xl" | "2xl";
  printable?: boolean;
  children: React.ReactNode;
}

const WIDTHS = {
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
};

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = "lg",
  printable = false,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4 overflow-y-auto ${
        printable ? "print:static print:bg-white print:p-0 print:block" : "no-print"
      }`}
      onClick={onClose}
    >
      <div
        className={`w-full ${WIDTHS[maxWidth]} bg-white rounded-[8px] shadow-2xl border border-[#EBEBEB] overflow-hidden my-auto ${
          printable ? "print:shadow-none print:border-0 print:max-w-none" : ""
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-[#EBEBEB] no-print">
          <div>
            <h3 className="text-[16px] font-semibold text-[#111111] tracking-[-0.01em]">{title}</h3>
            {subtitle && <p className="text-xs text-[#737373] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-[5px] text-[#737373] hover:text-[#111111] hover:bg-[#F5F5F5] transition-colors"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 max-h-[78vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
