import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * The passport lives in this browser (localStorage). There are no accounts: nobody signs up or in, and stamps are
 * not sent to a server. Keyed by location slug so a re-seeded database cannot orphan a stamp.
 *
 * Trade-off (product decision): stamps stay on this device and browser. Clearing site data or switching browsers
 * starts a fresh passport.
 */
export interface StampEntry {
  collected_at: string;
  method: "button" | "gps";
}

interface PassportState {
  stamps: Record<string, StampEntry>;
  /** Adds a stamp (no-op if it is already there) and returns the entry plus whether it was new. */
  add: (slug: string, method: StampEntry["method"]) => { entry: StampEntry; isNew: boolean };
  clear: () => void;
}

export const usePassportStore = create<PassportState>()(
  persist(
    (set, get) => ({
      stamps: {},
      add: (slug, method) => {
        const existing = get().stamps[slug];
        if (existing) return { entry: existing, isNew: false };
        const entry: StampEntry = { collected_at: new Date().toISOString(), method };
        set((s) => ({ stamps: { ...s.stamps, [slug]: entry } }));
        return { entry, isNew: true };
      },
      clear: () => set({ stamps: {} }),
    }),
    { name: "tth-passport-v1" },
  ),
);

/** The one live city today (spec: Baltimore only; the data model already allows more). */
export const LIVE_CITY = "baltimore";
