"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  RotateCcw,
  MapPin,
  ArrowUpRight,
  Database,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  smartChatbotReply,
  type ChatbotContext,
  type ChatbotRoomCard,
} from "@/lib/ai/analytics";
import { formatVND, getRoomImage } from "@/lib/utils";

interface ChatMsg {
  id: number;
  sender: "bot" | "user";
  text: string;
  rooms?: ChatbotRoomCard[];
  sqlUsed?: string;
}

const INITIAL_SUGGESTIONS_PUBLIC = [
  "Tìm phòng trống dưới 4 triệu ở Thủ Đức",
  "So sánh A103 và A204",
  "Ước tính chi phí 1 tháng phòng A204",
  "Bảng giá điện nước & nội quy?",
];

const INITIAL_SUGGESTIONS_MANAGER = [
  "Tháng này phòng nào chưa đóng tiền?",
  "Phòng nào tiêu thụ điện tăng trên 30%?",
  "Có bao nhiêu hợp đồng sắp hết hạn?",
  "Tổng lợi nhuận 6 tháng gần nhất?",
];

function renderFormattedText(text: string) {
  return text.split("\n").map((line, lineIdx) => (
    <div key={lineIdx} className={lineIdx > 0 ? "mt-1" : ""}>
      {line.split("**").map((segment, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-semibold text-inherit">
            {segment}
          </strong>
        ) : (
          <span key={i}>{segment}</span>
        )
      )}
    </div>
  ));
}

export function ChatbotWidget() {
  const { dbReady, session } = useApp();
  const isManager = session?.user.role === "ADMIN" || session?.user.role === "LANDLORD";

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [chatCtx, setChatCtx] = useState<ChatbotContext>({});
  const [suggestions, setSuggestions] = useState<string[]>(INITIAL_SUGGESTIONS_PUBLIC);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 1,
      sender: "bot",
      text: "Xin chào! Tôi là **Trợ lý AI TroSmart**.\nTôi có thể tìm phòng theo ngân sách & tiện ích, so sánh phòng, ước tính tổng chi phí 1 tháng và tra cứu dữ liệu SQL trực tiếp!",
    },
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSuggestions(isManager ? INITIAL_SUGGESTIONS_MANAGER : INITIAL_SUGGESTIONS_PUBLIC);
  }, [isManager]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open, isTyping]);

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !dbReady) return;

    const userMsg: ChatMsg = { id: Date.now(), sender: "user", text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    setTimeout(() => {
      const reply = smartChatbotReply(trimmed, {
        ...chatCtx,
        role: session?.user.role ?? "GUEST",
        tenantId: session?.tenant_id ?? null,
      });
      setChatCtx(reply.nextContext);
      setSuggestions(reply.suggestions);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: "bot",
          text: reply.text,
          rooms: reply.rooms,
          sqlUsed: reply.sqlUsed,
        },
      ]);
      setIsTyping(false);
    }, 180);
  };

  const handleReset = () => {
    setChatCtx({});
    setSuggestions(isManager ? INITIAL_SUGGESTIONS_MANAGER : INITIAL_SUGGESTIONS_PUBLIC);
    setMessages([
      {
        id: Date.now(),
        sender: "bot",
        text: "Đã làm mới cuộc trò chuyện! Bạn muốn tìm phòng theo khu vực/giá, so sánh phòng hay tra cứu hóa đơn?",
      },
    ]);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 no-print">
      {open ? (
        <div className="w-[390px] max-w-[94vw] h-[560px] max-h-[82vh] bg-white rounded-[10px] shadow-2xl border border-[#E5E5E5] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 bg-[#2C2C2C] text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[6px] bg-[#E03C31] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-[13.5px] font-bold tracking-tight flex items-center gap-1.5">
                  TroSmart AI Assistant
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
                <div className="text-[11px] text-neutral-300">
                  Tìm phòng · So sánh · Tính chi phí · SQL AI
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handleReset}
                className="p-1.5 rounded-[5px] text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                title="Cuộc trò chuyện mới"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-[5px] text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Đóng chatbot"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F7F7F7]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-[8px] px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                    m.sender === "user"
                      ? "bg-[#E03C31] text-white"
                      : "bg-white text-[#2C2C2C] border border-[#E5E5E5] shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                  }`}
                >
                  {renderFormattedText(m.text)}

                  {/* Clickable Recommended Room Cards inside chat */}
                  {m.rooms && m.rooms.length > 0 && (
                    <div className="mt-2.5 space-y-2">
                      {m.rooms.map((rm) => (
                        <Link
                          key={rm.id}
                          href={`/rooms/${rm.id}`}
                          onClick={() => setOpen(false)}
                          className="flex gap-2.5 p-2 rounded-[6px] border border-[#EBEBEB] bg-[#FAFAFA] hover:border-[#E03C31] transition-colors group"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={getRoomImage(rm.id)}
                            alt={rm.room_code}
                            className="w-16 h-16 rounded-[4px] object-cover shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[12px] font-bold text-[#2C2C2C] group-hover:text-[#E03C31] truncate">
                                {rm.room_code} · {rm.name}
                              </span>
                              <ArrowUpRight className="w-3.5 h-3.5 text-[#737373] group-hover:text-[#E03C31] shrink-0" />
                            </div>
                            <div className="text-[12px] font-bold text-[#E03C31] mt-0.5">
                              {formatVND(rm.base_price)}/tháng · {rm.area_m2}m²
                            </div>
                            <div className="text-[11px] text-[#737373] flex items-center gap-1 truncate mt-0.5">
                              <MapPin className="w-3 h-3 shrink-0" />
                              {rm.property_name} ({rm.district})
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Transparent SQL Disclosure */}
                  {m.sqlUsed && (
                    <details className="mt-2 pt-2 border-t border-[#F0F0F0]">
                      <summary className="cursor-pointer text-[10.5px] font-semibold text-[#737373] hover:text-[#2C2C2C] inline-flex items-center gap-1 select-none">
                        <Database className="w-3 h-3" /> Xem truy vấn SQL đã chạy
                      </summary>
                      <pre className="mt-1.5 p-2 rounded-[4px] bg-[#1E1E1E] text-[#93C5FD] text-[10px] font-mono overflow-x-auto whitespace-pre-wrap">
                        {m.sqlUsed}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2 rounded-[8px] bg-white border border-[#E5E5E5] text-[12px] text-[#737373]">
                  AI đang phân tích dữ liệu SQL...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Dynamic Follow-up Suggestions */}
          <div className="px-3 py-2 bg-white border-t border-[#EBEBEB] flex flex-wrap gap-1.5">
            {suggestions.slice(0, 4).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="text-[11px] px-2.5 py-1 rounded-[4px] bg-[#FFF5F4] border border-[#FADBD8] text-[#B91C1C] hover:bg-[#E03C31] hover:text-white transition-colors text-left"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 bg-white border-t border-[#E5E5E5] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="VD: Tìm phòng ban công dưới 4tr ở Thủ Đức..."
              className="flex-1 text-[12.5px] px-3 py-2 rounded-[6px] border border-[#D4D4D4] focus:outline-none focus:border-[#E03C31]"
            />
            <button
              type="submit"
              disabled={!dbReady || !input.trim()}
              className="p-2 rounded-[6px] bg-[#E03C31] text-white hover:bg-[#C62F25] disabled:opacity-40 transition-colors"
              aria-label="Gửi tin nhắn"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#E03C31] text-white shadow-lg shadow-[#E03C31]/30 hover:bg-[#C62F25] transition-colors"
        >
          <MessageSquare className="w-4 h-4" />
          <span className="text-[13px] font-semibold hidden sm:inline">Trợ lý AI</span>
        </button>
      )}
    </div>
  );
}
