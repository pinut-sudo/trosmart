"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { dbEngine } from "@/lib/db/engine";
import { logoutUser, restoreSession } from "@/lib/auth/session";
import type { AuthSession } from "@/lib/types";

interface AppContextValue {
  dbReady: boolean;
  dbError: string | null;
  session: AuthSession | null;
  authLoading: boolean;
  refreshTick: number;
  unreadCount: number;
  setSession: (s: AuthSession | null) => void;
  logout: () => void;
  triggerRefresh: () => void;
}

const AppContext = createContext<AppContextValue>({
  dbReady: false,
  dbError: null,
  session: null,
  authLoading: true,
  refreshTick: 0,
  unreadCount: 0,
  setSession: () => {},
  logout: () => {},
  triggerRefresh: () => {},
});

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [session, setSessionState] = useState<AuthSession | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const computeUnread = useCallback((sess: AuthSession | null) => {
    if (!dbEngine.isReady() || !sess) {
      setUnreadCount(0);
      return;
    }
    try {
      const row = dbEngine.queryOne<{ cnt: number }>(
        `SELECT COUNT(*) AS cnt FROM notifications
         WHERE is_read = 0
           AND (target_user_id = ? OR (target_user_id IS NULL AND (target_role = 'ALL' OR target_role = ?)))`,
        [sess.user.id, sess.user.role]
      );
      setUnreadCount(row?.cnt ?? 0);
    } catch {
      setUnreadCount(0);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await dbEngine.init();
        if (!mounted) return;
        setDbReady(true);
        const restored = await restoreSession();
        if (!mounted) return;
        setSessionState(restored);
        computeUnread(restored);
      } catch (err) {
        if (!mounted) return;
        setDbError(err instanceof Error ? err.message : "Không thể khởi tạo cơ sở dữ liệu SQLite.");
      } finally {
        if (mounted) setAuthLoading(false);
      }
    })();

    const unsub = dbEngine.subscribe(() => {
      setRefreshTick((t) => t + 1);
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, [computeUnread]);

  useEffect(() => {
    computeUnread(session);
  }, [session, refreshTick, computeUnread]);

  const setSession = useCallback((s: AuthSession | null) => {
    setSessionState(s);
  }, []);

  const logout = useCallback(() => {
    logoutUser();
    setSessionState(null);
    setUnreadCount(0);
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  return (
    <AppContext.Provider
      value={{
        dbReady,
        dbError,
        session,
        authLoading,
        refreshTick,
        unreadCount,
        setSession,
        logout,
        triggerRefresh,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
