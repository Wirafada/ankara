"use client";
/** Hook klien untuk skor sungguhan; datanya di live-store.ts. */
import { useSyncExternalStore } from "react";
import { subscribe, version } from "./live-store";
export { liveAspect, liveCount, liveOf, type LiveCell } from "./live-store";

export function useLive() {
  return useSyncExternalStore(subscribe, version, () => 0);
}
