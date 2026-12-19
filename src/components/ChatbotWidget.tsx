"use client";

import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send, Sparkles } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { answerChatbotQuestion } from "@/lib/ai/analytics";

interface ChatMsg {
  id: number;
  sender: "bot" | "user";
  text: string;
}

const QUICK_PROMPTS = [
  "Hiện còn phòng trống nào?",
  "Bảng giá điện nước & dịch vụ?",
  "Nội quy và giờ giấc khu trọ?",
  "Hóa đơn tiền phòng của tôi?",
];

export function ChatbotWidget() {
  const { dbReady, session } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 1,
      sender: "bot",
      text: "Xin chào! Tôi là Trợ lý AI TroSmart. Bạn cần tra cứu phòng trống, bảng giá dịch vụ, nội quy hay hóa đơn?",
    },
  ]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !dbReady) return;
    const reply = answerChatbotQuestion(trimmed, session?.tenant_id);
    setMessages((prev) => [
      ...prev,
      { id: Date.now(), sender: "user", text: trimmed },
      { id: Date.now() + 1, sender: "bot", text: reply },
    ]);
    setInput("");
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 no-print">
      {open ? (
        <div className="w-[360px] max-w-[92vw] h-[490px] bg-white rounded-[8px] shadow-2xl border border-[#EBEBEB] flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-[#111111] text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-[5px] bg-white/10 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-white" />
              </div>
              <div>
                <div className="text-[13px] font-semibold tracking-tight">TroSmart AI Concierge</div>
                <div className="text-[11px] text-neutral-400">Hỗ trợ phòng trọ & dịch vụ 24/7</div>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1 rounded-[5px] text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Đóng chatbot"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#FAFAFA]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-[6px] px-3 py-2 text-xs leading-relaxed whitespace-pre-line ${
                    m.sender === "user"
                      ? "bg-[#111111] text-white"
                      : "bg-white text-[#111111] border border-[#EBEBEB]"
                  }`}
                >
                  {m.text.replace(/\*\*/g, "")}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="px-3 py-2 bg-white border-t border-[#EBEBEB] flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                className="text-[11px] px-2.5 py-1 rounded-[4px] bg-[#F5F5F5] text-[#525252] hover:bg-[#111111] hover:text-white transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 bg-white border-t border-[#EBEBEB] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu hỏi về phòng trọ..."
              className="flex-1 text-xs px-3 py-2 rounded-[5px] border border-[#E5E5E5] focus:outline-none focus:border-[#111111]"
            />
            <button
              type="submit"
              disabled={!dbReady || !input.trim()}
              className="p-2 rounded-[5px] bg-[#111111] text-white hover:bg-[#262626] disabled:opacity-40 transition-colors"
              aria-label="Gửi tin nhắn"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-[6px] bg-[#111111] text-white shadow-lg hover:bg-[#262626] transition-colors"
        >
          <MessageSquare className="w-4 h-4" />
          <span className="text-[13px] font-medium hidden sm:inline">Hỏi AI</span>
        </button>
      )}
    </div>
  );
}
