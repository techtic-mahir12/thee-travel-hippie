/**
 * CheckInAdapter (spec, architecture): how the app gathers proof that the visitor is collecting a stamp.
 *
 * Today: a button tap, no extra proof. Later: browser GPS (`navigator.geolocation`) or a QR scan; the adapter would
 * return the coordinates or code, a server-side check would be added then (there is no server-side stamp today: the passport lives in the browser).
 */
export interface CheckInAdapter {
  method: "button" | "gps";
  /** Resolves when the visitor may collect; rejects with a plain-language message when they may not. */
  prove(): Promise<void>;
}

export const buttonCheckIn: CheckInAdapter = {
  method: "button",
  prove: async () => undefined,
};

/** The adapter in use. */
export const checkInAdapter: CheckInAdapter = buttonCheckIn;
