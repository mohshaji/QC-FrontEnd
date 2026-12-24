import { createContext, useContext, useEffect, useState } from "react";
import { onSessionChange, post, readSession, writeSession } from "./api.js";
import { clearDrafts, currentDraft } from "./drafts.js";

const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);
export const homeFor = (user) => (user.role === "admin" ? "/inspections" : "/overview");

export function SessionProvider({ children }) {
  const [session, setSession] = useState(readSession);
  useEffect(() => onSessionChange(setSession), []);

  const login = async (email, password) => {
    const result = await post("/auth/login", { email, password });
    writeSession(result);
    return result.user;
  };

  const logout = async () => {
    const userId = session?.user.id;
    try {
      const draft = await currentDraft(userId);
      if (draft && navigator.onLine) {
        await post("/inspection-slots/release", { lineId: draft.lineId, slotStart: draft.slotStart, token: draft.token });
      }
      await clearDrafts(userId);
    } catch (error) {
      console.warn("Draft cleanup failed", error);
    }
    writeSession(null);
  };

  return <SessionContext value={{ user: session?.user, login, logout }}>{children}</SessionContext>;
}
