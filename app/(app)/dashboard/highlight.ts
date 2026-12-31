import { useSyncExternalStore } from "react";

/** The queue and the map are separate, so they share which students are pointed at. */
const nobody: string[] = [];
let codes = nobody;
const listeners = new Set<() => void>();

function setCodes(next: string[]) {
  codes = next.length ? next : nobody;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    codes = nobody;
  };
}

export function useHighlight() {
  return [useSyncExternalStore(subscribe, () => codes, () => nobody), setCodes] as const;
}
