import { Suspense, useEffect, useState } from "react";
import { Dialog, Modal, ModalOverlay } from "react-aria-components";
import { NavLink, Outlet, useLocation } from "react-router";
import { useOnline, useQuery, useSlowConnection } from "../lib/hooks.js";
import { applyUpdate, useNeedRefresh } from "../lib/pwa.js";
import { useSession } from "../lib/session.jsx";
import { useToast } from "./Toast.jsx";
import { Icon, Notice } from "./ui.jsx";

const NAV = {
  admin: [
    ["/users", "Users", "users"], ["/products", "Products", "product"], ["/lines", "Lines", "lines"],
    ["/inspections", "Inspections", "inspections"], ["/exceptions", "Exceptions", "exception"],
    ["/notifications", "Notifications", "bell"],
  ],
  operator: [["/start", "Inspection", "inspection"], ["/overview", "Overview", "dashboard"], ["/exceptions", "Exceptions", "exception"]],
};

const itemClass = "relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium md:flex-col md:gap-1 md:px-1 md:text-[0.68rem]";

function Nav({ unread, onNavigate }) {
  const { user, logout } = useSession();
  const { pathname } = useLocation();
  const needRefresh = useNeedRefresh();
  const toast = useToast();
  const [updating, setUpdating] = useState(false);

  const update = async () => {
    setUpdating(true);
    try {
      await applyUpdate();
      // The page reloads once the new worker takes control.
      setTimeout(() => setUpdating(false), 10_000);
    } catch {
      setUpdating(false);
      toast("The update failed. Try again when you are online.", "error");
    }
  };

  return (
    <nav aria-label="Main" className="flex h-full min-h-0 flex-col gap-1 overflow-y-auto">
      {NAV[user.role].map(([to, label, icon]) => (
        <NavLink key={to} to={to} onClick={onNavigate} className={({ isActive }) => `${itemClass} ${isActive || (to === "/start" && pathname === "/inspection") ? "bg-on-primary text-primary" : ""}`}>
          <Icon name={icon} />
          <span>{label}</span>
          {to === "/notifications" && unread > 0 && (
            <span className="ml-auto rounded-full bg-muted px-1.5 text-xs font-bold text-primary tabular-nums md:absolute md:top-0 md:right-1 md:ml-0">
              {unread > 99 ? "99+" : unread}<span className="sr-only"> unread</span>
            </span>
          )}
        </NavLink>
      ))}
      <div className="mt-auto flex flex-col gap-1 pt-4">
        {needRefresh && pathname !== "/inspection" && (
          <button type="button" className={`${itemClass} border border-muted`} onClick={update} disabled={updating}>
            <Icon name="refresh" />
            <span>{updating ? "Updating…" : "Update"}</span>
          </button>
        )}
        <button type="button" className={itemClass} onClick={logout}>
          <Icon name="logout" />
          <span>Sign out</span>
        </button>
      </div>
    </nav>
  );
}

export function Layout() {
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const online = useOnline();
  const slow = useSlowConnection();
  const unread = useQuery(user.role === "admin" ? "/notifications/unread-count" : null, { poll: 30_000 }).data?.count;

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.append(meta);
    return () => meta.remove();
  }, []);

  return (
    <div className="safe-area flex h-dvh flex-col bg-primary md:flex-row">
      <header className="flex items-center justify-between px-4 py-2 text-on-primary md:hidden">
        <span role="img" aria-label="eQMS" className="icon h-7 w-24" style={{ "--icon": "url(/images/eqms.svg)" }} />
        <button type="button" className="btn border-on-primary" aria-expanded={open} onClick={() => setOpen(true)}>
          Menu{unread > 0 && <span className="rounded-full bg-muted px-1.5 text-xs text-primary tabular-nums">{unread}</span>}
        </button>
      </header>
      <aside className="hidden w-24 shrink-0 flex-col gap-4 px-2 py-4 text-on-primary md:flex">
        <img src="/images/icon.svg" alt="eQMS" className="mx-auto h-10" />
        <div className="min-h-0 flex-1"><Nav unread={unread} /></div>
      </aside>
      <ModalOverlay isOpen={open} isDismissable onOpenChange={setOpen} className="fixed inset-0 z-30 bg-primary/50 md:hidden">
        <Modal className="safe-area ml-auto h-dvh w-64 bg-primary text-on-primary shadow-xl">
          <Dialog aria-label="Navigation" className="flex h-full flex-col gap-2 p-3 outline-none">
            <button type="button" className="btn self-end border-on-primary" onClick={() => setOpen(false)}>Close</button>
            <div className="min-h-0 flex-1"><Nav unread={unread} onNavigate={() => setOpen(false)} /></div>
          </Dialog>
        </Modal>
      </ModalOverlay>
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-t-3xl bg-surface md:my-2 md:mr-2 md:rounded-3xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 p-4 md:p-6">
          {!online && <Notice tone="error">You are offline. Drafts stay on this device; saving needs a connection.</Notice>}
          {online && slow && <Notice>Your connection is slow. Requests may take longer than usual.</Notice>}
          <Suspense fallback={<p role="status" className="py-10 text-center text-sm">Loading…</p>}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
