import { useSyncExternalStore } from "react";
import { registerSW } from "virtual:pwa-register";

let needRefresh = false;
const listeners = new Set();
let update;

export function registerServiceWorker() {
  update = registerSW({
    immediate: true,
    onNeedRefresh() {
      needRefresh = true;
      listeners.forEach((listener) => listener());
    },
  });
}
export const applyUpdate = () => update(true);
export const useNeedRefresh = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => needRefresh,
  );
