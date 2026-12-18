import { create } from "zustand";

import type { GuideState } from "../types";

export interface Toast {
  id: number;
  message: string;
  tone: "success" | "info" | "error";
}

/** A stamp the guest tried to collect; kept in memory until they sign up (spec: guest stamp is kept). */
export interface PendingStamp {
  locationId: number;
  locationSlug: string;
  locationName: string;
}

interface UIState {
  /** +1 when navigating deeper (zoom in), -1 when going back (zoom out). */
  direction: 1 | -1;
  setDirection: (d: 1 | -1) => void;

  guide: { state: GuideState; text: string | null; minimized: boolean };
  /** Make the guide say something. Any scene may call this; the Guide component renders it. */
  say: (text: string | null, state?: GuideState) => void;
  setGuideState: (state: GuideState) => void;
  setGuideMinimized: (minimized: boolean) => void;

  pendingStamp: PendingStamp | null;
  setPendingStamp: (p: PendingStamp | null) => void;

  authSheet: "closed" | "signup" | "signin";
  openAuth: (mode: "signup" | "signin") => void;
  closeAuth: () => void;

  /** Bumped after a stamp lands so the passport button count can tick. */
  stampPulse: number;
  pulseStamp: () => void;

  /** The stamp celebration currently playing on the location screen (rendered via <StampPress>). */
  celebration: { stampArt: string; name: string } | null;
  setCelebration: (c: { stampArt: string; name: string } | null) => void;

  toasts: Toast[];
  toast: (message: string, tone?: Toast["tone"]) => void;
  dismissToast: (id: number) => void;
}

let toastId = 1;

export const useUI = create<UIState>((set) => ({
  direction: 1,
  setDirection: (direction) => set({ direction }),

  guide: { state: "idle", text: null, minimized: false },
  say: (text, state = "tip") => set((s) => ({ guide: { ...s.guide, text, state } })),
  setGuideState: (state) => set((s) => ({ guide: { ...s.guide, state } })),
  setGuideMinimized: (minimized) => set((s) => ({ guide: { ...s.guide, minimized } })),

  pendingStamp: null,
  setPendingStamp: (pendingStamp) => set({ pendingStamp }),

  authSheet: "closed",
  openAuth: (mode) => set({ authSheet: mode }),
  closeAuth: () => set({ authSheet: "closed" }),

  stampPulse: 0,
  pulseStamp: () => set((s) => ({ stampPulse: s.stampPulse + 1 })),

  celebration: null,
  setCelebration: (celebration) => set({ celebration }),

  toasts: [],
  toast: (message, tone = "success") =>
    set((s) => ({ toasts: [...s.toasts, { id: toastId++, message, tone }] })),
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
