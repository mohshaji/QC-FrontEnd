const BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const SESSION_KEY = "eqms.session";
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

// In-memory response cache, scoped to the signed-in session.
const cache = new Map();
const listeners = new Set();
export const getCached = (path) => cache.get(path);
export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
/** Drops cached responses and asks mounted queries to refetch. */
export function invalidate() {
  cache.clear();
  listeners.forEach((listener) => listener());
}

const sessionListeners = new Set();
export const onSessionChange = (listener) => {
  sessionListeners.add(listener);
  return () => sessionListeners.delete(listener);
};
export function writeSession(session) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
  cache.clear();
  sessionListeners.forEach((listener) => listener(session));
}
window.addEventListener("storage", (event) => {
  if (event.key !== SESSION_KEY) return;
  cache.clear();
  sessionListeners.forEach((listener) => listener(readSession()));
});

async function request(method, path, body) {
  const token = readSession()?.token;
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        "X-Time-Zone": timeZone,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check your connection and try again.", 0, "network");
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    // Ignore a late 401 from a token that has already been replaced.
    if (res.status === 401 && token && token === readSession()?.token) writeSession(null);
    throw new ApiError(data?.error || "The request failed.", res.status, data?.code);
  }
  return data;
}

export async function get(path) {
  const token = readSession()?.token;
  const data = await request("GET", path);
  if (token === readSession()?.token) cache.set(path, data);
  return data;
}

async function mutate(method, path, body) {
  const data = await request(method, path, body);
  invalidate();
  return data;
}
export const post = (path, body) => mutate("POST", path, body);
export const put = (path, body) => mutate("PUT", path, body);
export const del = (path) => mutate("DELETE", path);

export function query(path, params = {}) {
  const search = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null));
  return search.size ? `${path}?${search}` : path;
}
