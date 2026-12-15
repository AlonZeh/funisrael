"use client";

import { create } from "zustand";

/**
 * Admin session state.
 *
 * The password is verified on the server (`/api/admin/login`) and the session
 * is kept in an httpOnly cookie, so neither the password nor the session can
 * be read from client-side JavaScript.
 */

export type AdminLoginResult = "ok" | "invalid" | "not-configured" | "error";

interface AdminStore {
  /** `null` while the session is still being checked. */
  isAuthenticated: boolean | null;
  refresh: () => Promise<void>;
  login: (password: string) => Promise<AdminLoginResult>;
  logout: () => Promise<void>;
}

export const useAdminStore = create<AdminStore>()((set) => ({
  isAuthenticated: null,
  refresh: async () => {
    try {
      const res = await fetch("/api/admin/session", { cache: "no-store" });
      const data = await res.json();
      set({ isAuthenticated: Boolean(data?.authenticated) });
    } catch {
      set({ isAuthenticated: false });
    }
  },
  login: async (password) => {
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });
      if (res.ok) {
        set({ isAuthenticated: true });
        return "ok";
      }
      if (res.status === 503) return "not-configured";
      if (res.status === 401) return "invalid";
      return "error";
    } catch {
      return "error";
    }
  },
  logout: async () => {
    try {
      await fetch("/api/admin/session", { method: "DELETE" });
    } finally {
      set({ isAuthenticated: false });
    }
  }
}));
