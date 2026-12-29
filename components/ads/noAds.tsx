"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";

let count = 0;
const listeners = new Set<() => void>();
const change = (n: number) => {
  count += n;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Na página que renderiza este componente, o AdSense não é carregado. */
export function NoAds() {
  useLayoutEffect(() => {
    change(1);
    return () => change(-1);
  }, []);
  return null;
}

export const useAdsBlocked = () => useSyncExternalStore(subscribe, () => count > 0, () => false);
