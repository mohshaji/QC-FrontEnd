import { useState } from "react";
import { Dialog, Heading, Modal as AriaModal, ModalOverlay, Tab, TabList, TabPanel, Tabs as AriaTabs } from "react-aria-components";
import { useSearchParams } from "react-router";
import { useSession } from "../lib/session.jsx";
import { useToast } from "./Toast.jsx";

export const Icon = ({ name, className = "" }) => (
  <span aria-hidden="true" className={`icon ${className}`} style={{ "--icon": `url(/icons/${name}.svg)` }} />
);

const VARIANTS = { primary: "btn-primary", outline: "btn-outline", danger: "btn-danger", plain: "btn-plain" };
export function Button({ variant = "primary", className = "", type = "button", busy, disabled, children, ...props }) {
  return (
    <button type={type} className={`btn ${VARIANTS[variant]} ${className}`} disabled={disabled || busy} {...props}>
      {busy ? "Working…" : children}
    </button>
  );
}

export const IconButton = ({ icon, label, className = "", ...props }) => (
  <button type="button" aria-label={label} title={label} className={`inline-flex size-10 items-center justify-center rounded-full disabled:opacity-40 ${className}`} {...props}>
    <Icon name={icon} />
  </button>
);

export function Field({ label, hint, children, className = "" }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 text-sm font-medium ${className}`}>
      <span>{label}</span>
      {children}
      {hint && <span className="text-xs font-normal opacity-75">{hint}</span>}
    </label>
  );
}
export const Input = ({ className = "", ...props }) => <input className={`input ${className}`} {...props} />;
export const Textarea = (props) => <textarea className="input" {...props} />;
export function Select({ children, className = "", ...props }) {
  return (
    <select className={`input ${className}`} {...props}>
      {children}
    </select>
  );
}
export const Check = ({ label, ...props }) => (
  <label className="flex min-h-9 items-center gap-2 text-sm font-medium">
    <input type="checkbox" className="size-5 accent-primary" {...props} />
    <span>{label}</span>
  </label>
);

const TONES = {
  Pending: "border-amber-700 text-amber-800",
  Approved: "border-green-800 text-green-800",
  Completed: "border-green-800 text-green-800",
  Active: "border-green-800 text-green-800",
  Available: "border-primary",
  Rejected: "border-red-700 text-red-700",
  Missed: "border-red-700 text-red-700",
  Faulty: "border-red-700 bg-red-700 text-white",
};
export const Badge = ({ children, tone = children }) => (
  <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONES[tone] || "border-muted"}`}>
    {children}
  </span>
);

export function Notice({ tone = "info", children, action }) {
  const style = tone === "error" ? "border-red-700 text-red-800" : "border-muted";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 bg-card px-4 py-3 text-sm ${style}`}>
      <span>{children}</span>
      {action}
    </div>
  );
}

/** Loading, error and empty states around a useQuery result. */
export function DataState({ query, empty, isEmpty, children }) {
  const { data, error, loading, reload } = query;
  if (loading) return <p role="status" className="py-10 text-center text-sm">Loading…</p>;
  if (!data) {
    return (
      <Notice tone="error" action={<Button variant="outline" onClick={reload}>Try again</Button>}>
        {error.message}
      </Notice>
    );
  }
  return (
    <>
      {error && <Notice tone="error">Showing earlier data. {error.message}</Notice>}
      {isEmpty?.(data) ? <p className="card py-10 text-center text-sm">{empty}</p> : children(data)}
    </>
  );
}

export function PageHeader({ title, query, children }) {
  const { user } = useSession();
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold">{title}</h1>
      <div className="flex flex-wrap items-center gap-2">
        {query && <IconButton icon="refresh" label="Refresh" onClick={query.reload} disabled={query.refreshing} />}
        {children}
        <span className="flex max-w-60 items-center gap-2 rounded-full border border-border/50 px-3 py-1.5 text-sm font-medium">
          <Icon name="user" />
          <span className="truncate">{user.name}</span>
        </span>
      </div>
    </header>
  );
}

export function Modal({ title, onClose, children, wide, dismissable = true }) {
  return (
    <ModalOverlay isOpen isDismissable={dismissable} onOpenChange={(open) => !open && onClose()} className="safe-area fixed inset-0 z-40 flex items-end justify-center bg-primary/60 sm:items-center">
      <AriaModal className={`m-2 flex max-h-[calc(100dvh-1rem)] w-full flex-col rounded-2xl border border-border bg-card text-primary ${wide ? "max-w-3xl" : "max-w-lg"}`}>
        <Dialog className="flex min-h-0 flex-col outline-none">
          <div className="flex items-start justify-between gap-3 border-b border-border/20 px-5 py-3">
            <Heading slot="title" className="text-lg font-bold break-words">{title}</Heading>
            <button type="button" className="btn btn-plain" onClick={onClose}>Close</button>
          </div>
          <div className="flex flex-col gap-4 overflow-y-auto overscroll-contain p-5">{children}</div>
        </Dialog>
      </AriaModal>
    </ModalOverlay>
  );
}

/** Runs an async action with a busy flag and toast feedback. */
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async (action, success) => {
    setBusy(true);
    try {
      const result = await action();
      if (result?.warning) toast(result.warning, "error");
      else if (success) toast(success);
      return true;
    } catch (error) {
      toast(error.message, "error");
      return false;
    } finally {
      setBusy(false);
    }
  };
  return [busy, run];
}

export function Confirm({ title, message, label = "Delete", onConfirm, onClose, success }) {
  const [busy, run] = useAction();
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm break-words">{message}</p>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button variant="danger" busy={busy} onClick={async () => (await run(onConfirm, success)) && onClose()}>{label}</Button>
      </div>
    </Modal>
  );
}

export function FormModal({ title, onClose, onSubmit, success = "Saved.", submitLabel = "Save", children, wide }) {
  const [busy, run] = useAction();
  const submit = async (event) => {
    event.preventDefault();
    if (await run(onSubmit, success)) onClose();
  };
  return (
    <Modal title={title} onClose={onClose} wide={wide} dismissable={false}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {children}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" busy={busy}>{submitLabel}</Button>
        </div>
      </form>
    </Modal>
  );
}

/** Keyboard-operable tabs whose selection lives in ?tab= so links and history work. */
export function Tabs({ label, tabs }) {
  const [params, setParams] = useSearchParams();
  const selected = tabs.some((t) => t.id === params.get("tab")) ? params.get("tab") : tabs[0].id;
  return (
    <AriaTabs selectedKey={selected} onSelectionChange={(key) => setParams({ tab: key })} className="flex flex-col gap-4">
      <TabList aria-label={label} className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Tab key={t.id} id={t.id} className="cursor-pointer rounded-full border border-border px-4 py-2 text-sm font-semibold outline-none data-focus-visible:ring-4 data-focus-visible:ring-muted data-selected:bg-primary data-selected:text-on-primary">
            {t.label}
          </Tab>
        ))}
      </TabList>
      {tabs.map((t) => (
        <TabPanel key={t.id} id={t.id} className="flex flex-col gap-4 outline-none">{t.content}</TabPanel>
      ))}
    </AriaTabs>
  );
}

export function Pagination({ data, onPage }) {
  if (!data || data.pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-3 text-sm tabular-nums">
      <IconButton icon="angle-left" label="Previous page" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)} />
      <span>Page {data.page} of {data.pages} · {data.total} total</span>
      <IconButton icon="angle-right" label="Next page" disabled={data.page >= data.pages} onClick={() => onPage(data.page + 1)} />
    </nav>
  );
}
