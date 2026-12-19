"use client";

import React, { useState } from "react";
import { Send, Sparkles, Code2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { askNaturalLanguageAssistant, type AiAssistantResponse } from "@/lib/ai/analytics";

const SAMPLE_QUESTIONS = [
  "Tháng này còn những phòng nào chưa đóng tiền?",
  "Phòng nào có mức tiêu thụ điện tăng trên 30% so với tháng trước?",
  "Có bao nhiêu hợp đồng sẽ hết hạn trong 30 ngày tới?",
  "Tổng lợi nhuận trong 6 tháng gần nhất là bao nhiêu?",
  "Hiện còn những phòng trống nào và tỷ lệ lấp đầy?",
];

export default function AiAssistantPage() {
  const { dbReady } = useApp();
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<AiAssistantResponse[]>([]);

  const handleAsk = (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed || !dbReady) return;
    const res = askNaturalLanguageAssistant(trimmed);
    setHistory((prev) => [res, ...prev]);
    setQuestion("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em] inline-flex items-center gap-2">
          Trợ lý AI Tra cứu dữ liệu (NL-to-SQL)
          <Sparkles className="w-4 h-4 text-[#16A34A]" />
        </h1>
        <p className="text-[13px] text-[#737373]">
          Đặt câu hỏi bằng tiếng Việt tự nhiên — hệ thống tự sinh câu lệnh SQL, thực thi trực tiếp trên SQLite và trả kết quả minh bạch.
        </p>
      </div>

      <div className="urbn-card p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(question);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Hỏi dữ liệu nhà trọ bằng tiếng Việt..."
            className="urbn-input flex-1"
          />
          <button type="submit" disabled={!dbReady || !question.trim()} className="urbn-btn-primary">
            <Send className="w-4 h-4" /> Truy vấn AI
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => handleAsk(q)}
              className="px-3 py-1.5 rounded-[5px] bg-[#F7F7F7] border border-[#EBEBEB] text-[12px] text-[#525252] hover:bg-[#111111] hover:text-white transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {history.map((item, idx) => (
          <div key={idx} className="urbn-card p-5 space-y-4">
            <div className="text-[14px] font-semibold text-[#111111]">Hỏi: {item.question}</div>
            <div className="p-3.5 rounded-[5px] bg-[#F7F7F7] border border-[#EBEBEB] text-[13px] text-[#111111] leading-relaxed">
              {item.answer.replace(/\*\*/g, "")}
            </div>

            <div>
              <div className="text-[11px] font-semibold text-[#737373] uppercase tracking-wider mb-1.5 inline-flex items-center gap-1">
                <Code2 className="w-3.5 h-3.5" /> Câu lệnh SQL được sinh tự động
              </div>
              <pre className="p-3.5 rounded-[5px] bg-[#111111] text-[#E5E5E5] text-[11px] overflow-x-auto leading-relaxed">
                {item.sql}
              </pre>
            </div>

            {item.rows.length > 0 && (
              <div className="overflow-x-auto border border-[#EBEBEB] rounded-[5px]">
                <table className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="bg-[#FAFAFA] border-b border-[#EBEBEB] text-[#737373]">
                      {item.columns.map((c) => (
                        <th key={c} className="py-2 px-3 font-semibold whitespace-nowrap">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F0F0]">
                    {item.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {item.columns.map((c) => (
                          <td key={c} className="py-2 px-3 whitespace-nowrap tabular-nums">
                            {String(row[c] ?? "—")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
