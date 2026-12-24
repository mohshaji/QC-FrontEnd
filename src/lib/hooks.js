import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { get, getCached, subscribe } from "./api.js";

/** Cached GET that refreshes on mutation, reconnect, tab return and an optional poll. */
export function useQuery(path, { poll } = {}) {
  const [state, setState] = useState(() => ({ path, data: path ? getCached(path) : undefined }));
  const [tick, setTick] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!path) return undefined;
    let live = true;
    setRefreshing(true);
    get(path).then(
      (data) => live && (setState({ path, data }), setRefreshing(false)),
      (error) => live && (setState((s) => ({ path, data: s.path === path ? s.data : undefined, error })), setRefreshing(false)),
    );
    return () => {
      live = false;
    };
  }, [path, tick]);

  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && reload();
    const unsubscribe = subscribe(reload);
    window.addEventListener("online", reload);
    document.addEventListener("visibilitychange", onVisible);
    const timer = poll ? setInterval(onVisible, poll) : null;
    return () => {
      unsubscribe();
      window.removeEventListener("online", reload);
      document.removeEventListener("visibilitychange", onVisible);
      if (timer) clearInterval(timer);
    };
  }, [reload, poll]);

  const fresh = state.path === path;
  const data = fresh ? state.data : getCached(path);
  const error = fresh ? state.error : undefined;
  return { data, error, loading: !data && !error, refreshing, reload };
}

const onlineStore = (notify) => {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  navigator.connection?.addEventListener("change", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
    navigator.connection?.removeEventListener("change", notify);
  };
};
export const useOnline = () => useSyncExternalStore(onlineStore, () => navigator.onLine);
export const useSlowConnection = () =>
  useSyncExternalStore(onlineStore, () => /(^|-)2g$/.test(navigator.connection?.effectiveType || ""));

export function useTitle(title) {
  useEffect(() => {
    document.title = `${title} · eQMS`;
  }, [title]);
}
