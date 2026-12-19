"use client";

import React, { useMemo, useState } from "react";
import { Bell, CheckCheck, Plus } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { Modal } from "@/components/Modal";
import type { NotificationItem } from "@/lib/types";

export default function NotificationsPage() {
  const { dbReady, session, refreshTick } = useApp();
  const isManager = session?.user.role !== "TENANT";
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [targetRole, setTargetRole] = useState<"ALL" | "TENANT" | "LANDLORD">("TENANT");

  const items = useMemo(() => {
    if (!dbReady || !dbEngine.isReady() || !session) return [] as NotificationItem[];
    return dbEngine.query<NotificationItem>(
      `SELECT n.*, u.full_name AS sender_name
       FROM notifications n
       LEFT JOIN users u ON n.sender_id = u.id
       WHERE n.target_user_id = ?
          OR (n.target_user_id IS NULL AND (n.target_role = 'ALL' OR n.target_role = ?))
          OR ? = 'ADMIN'
       ORDER BY n.created_at DESC`,
      [session.user.id, session.user.role, session.user.role]
    );
  }, [dbReady, session, refreshTick]);

  const markRead = async (id: number) => {
    await dbEngine.execute("UPDATE notifications SET is_read = 1 WHERE id = ?", [id]);
  };

  const markAllRead = async () => {
    await dbEngine.execute("UPDATE notifications SET is_read = 1");
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    await dbEngine.execute(
      `INSERT INTO notifications (sender_id, target_role, target_user_id, property_id, type, title, content, is_read)
       VALUES (?, ?, NULL, NULL, 'GENERAL', ?, ?, 0)`,
      [session?.user.id ?? 2, targetRole, title.trim(), content.trim()]
    );
    setTitle("");
    setContent("");
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">Thông báo</h1>
          <p className="text-[13px] text-[#737373]">
            Cảnh báo hóa đơn, hợp đồng sắp hết hạn, phát hiện AI và thông báo vận hành khu trọ.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={markAllRead} className="urbn-btn-secondary text-xs">
            <CheckCheck className="w-3.5 h-3.5" /> Đánh dấu tất cả đã đọc
          </button>
          {isManager && (
            <button onClick={() => setModalOpen(true)} className="urbn-btn-primary text-xs">
              <Plus className="w-4 h-4" /> Gửi thông báo
            </button>
          )}
        </div>
      </div>

      <div className="urbn-card divide-y divide-[#F0F0F0]">
        {items.map((n) => (
          <div
            key={n.id}
            className={`p-4 flex items-start justify-between gap-4 transition-colors ${
              n.is_read === 0 ? "bg-[#FAFAFA]" : "bg-white"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-8 h-8 rounded-[5px] flex items-center justify-center shrink-0 mt-0.5 ${
                  n.is_read === 0
                    ? "bg-[#111111] text-white"
                    : "bg-[#F5F5F5] text-[#737373]"
                }`}
              >
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-semibold text-[#111111]">{n.title}</span>
                  <span className="px-1.5 py-0.5 rounded-[3px] bg-[#F5F5F5] text-[10px] text-[#737373] font-medium">
                    {n.type}
                  </span>
                </div>
                <p className="text-[12px] text-[#525252] mt-1 leading-relaxed">{n.content}</p>
                <div className="text-[11px] text-[#8A8A8A] mt-1.5">{n.created_at}</div>
              </div>
            </div>
            {n.is_read === 0 && (
              <button
                onClick={() => markRead(n.id)}
                className="text-[11px] font-medium text-[#111111] underline underline-offset-4 shrink-0"
              >
                Đã đọc
              </button>
            )}
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Gửi thông báo mới" maxWidth="md">
        <form onSubmit={handleSend} className="space-y-3.5">
          <div>
            <label className="urbn-label">Đối tượng nhận</label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value as "ALL" | "TENANT" | "LANDLORD")}
              className="urbn-input"
            >
              <option value="TENANT">Tất cả Người thuê</option>
              <option value="ALL">Toàn hệ thống</option>
              <option value="LANDLORD">Chủ nhà trọ</option>
            </select>
          </div>
          <div>
            <label className="urbn-label">Tiêu đề *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="urbn-input"
            />
          </div>
          <div>
            <label className="urbn-label">Nội dung *</label>
            <textarea
              rows={3}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="urbn-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="urbn-btn-secondary">
              Hủy
            </button>
            <button type="submit" className="urbn-btn-primary">
              Phát hành thông báo
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
