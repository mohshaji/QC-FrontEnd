import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ReasonFields } from "../components/Reasons.jsx";
import { useToast } from "../components/Toast.jsx";
import { Badge, Button, DataState, Field, FormModal, Notice, PageHeader, Select, useAction } from "../components/ui.jsx";
import { post } from "../lib/api.js";
import { deleteDraft, draftKey, listDrafts, newDraft, purgeExpired, setCurrentDraft } from "../lib/drafts.js";
import { formatDay, formatWindow, shiftName, uuid, weight } from "../lib/format.js";
import { useOnline, useQuery, useTitle } from "../lib/hooks.js";
import { useSession } from "../lib/session.jsx";

const LABELS = { available: "Available", in_progress: "In progress", completed: "Completed", unavailable: "Unavailable" };

function ReportReason({ view, lineId, onClose }) {
  const [form, setForm] = useState({ lineId, slotStart: "", reason: "", explanation: "" });
  // A completed window cannot take a reason.
  const done = view.lines.find((l) => l.id === form.lineId)?.status === "completed";
  const slots = view.reportSlots.filter((s) => !(done && s.start === view.slot.start));
  return (
    <FormModal title="Report an inspection reason" submitLabel="Submit" success="Reason submitted for review." onClose={onClose} onSubmit={() => post("/exceptions", { ...form, slotStart: form.slotStart || slots[0]?.start })}>
      <Field label="Line">
        <Select required value={form.lineId} onChange={(e) => setForm({ ...form, lineId: Number(e.target.value), slotStart: "" })}>
          {view.reportLines.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </Select>
      </Field>
      <Field label="Window">
        <Select required value={form.slotStart || slots[0]?.start || ""} onChange={(e) => setForm({ ...form, slotStart: e.target.value })}>
          {slots.map((s) => <option key={s.start} value={s.start}>{formatDay(s.shiftDate)} · {formatWindow(s.start, s.end, view.timeZone)}</option>)}
        </Select>
      </Field>
      {!slots.length && <p className="text-sm">This line has no remaining windows in this shift.</p>}
      <ReasonFields value={form} onChange={setForm} />
    </FormModal>
  );
}

function emptyMessage(view) {
  if (!view.userShift && !view.coveringFor.length) return "You do not have a recurring shift yet. Ask an administrator to assign one.";
  if (view.absent) return "You are marked absent for this shift, so your lines are covered by someone else.";
  if (!view.onShift) return `You are outside your shift. Your ${shiftName(view.userShift).toLowerCase()} shift lines appear when it starts.`;
  return "No active lines are assigned to you for this shift.";
}

export default function Start() {
  useTitle("Start Inspection");
  const { user } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const online = useOnline();
  const view = useQuery("/inspection-slots/current", { poll: 30_000 });
  const [selected, setSelected] = useState(null);
  const [reporting, setReporting] = useState(null);
  const [busy, run] = useAction();

  useEffect(() => {
    purgeExpired(user.id).catch(() => {});
  }, [user.id]);

  const start = (line, product) => run(async () => {
    const slotStart = view.data.slot.start;
    let drafts = [];
    try {
      drafts = await listDrafts(user.id);
    } catch {
      toast("Drafts cannot be stored on this device.", "error");
    }
    const sameWindow = drafts.filter((d) => d.lineId === line.id && d.slotStart === slotStart);
    let started;
    try {
      started = await post("/inspection-slots/start", { lineId: line.id, productId: product.id, token: sameWindow[0]?.token });
    } catch (error) {
      view.reload();
      throw error;
    }
    const key = draftKey(user.id, line.id, started.slot.start, product.id);
    const existing = sameWindow.find((d) => d.key === key);
    const draft = existing?.definitionHash === started.definitionHash
      ? { ...existing, token: started.token }
      : { ...newDraft(user.id, line, product, started), inspectionId: uuid() };
    if (existing && existing.definitionHash !== started.definitionHash) toast("The form changed, so the old draft was discarded.", "error");
    for (const other of sameWindow) if (other.key !== draft.key) await deleteDraft(other);
    try {
      await setCurrentDraft(draft);
    } catch {
      // The form still works from memory; it will warn that drafts are unavailable.
    }
    navigate("/inspection", { state: { draft } });
  });

  return (
    <>
      <PageHeader title="Start Inspection" query={view} />
      <DataState query={view}>
        {(d) => (
          <>
            <dl className="card grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <div><dt className="opacity-70">Current shift</dt><dd className="font-semibold">{shiftName(d.shift.name)}</dd></div>
              <div><dt className="opacity-70">Shift date</dt><dd className="font-semibold">{formatDay(d.shift.date)}</dd></div>
              <div><dt className="opacity-70">Inspection window</dt><dd className="font-semibold tabular-nums">{formatWindow(d.slot.start, d.slot.end, d.timeZone)}</dd></div>
            </dl>
            {d.coveringFor.length > 0 && <Notice>You are covering {d.coveringFor.join(", ")} for this shift.</Notice>}
            {!d.hasMaster && <Notice tone="error">No inspection master is active. Ask an administrator to activate one.</Notice>}
            {!d.lines.length && <Notice>{emptyMessage(d)}</Notice>}
            {d.reportSlots.length > 0 && d.reportLines.length > 0 && !d.onShift && (
              <Button variant="outline" className="self-start" onClick={() => setReporting(d.reportLines[0].id)}>Report a reason for your next shift</Button>
            )}
            <ul className="grid-cards">
              {d.lines.map((line) => {
                const resumable = line.status === "in_progress" && line.reservedByMe;
                const openable = line.status === "available" || resumable;
                return (
                  <li key={line.id} className="card flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-semibold">{line.name}</h2>
                      <Badge tone={LABELS[line.status]}>{LABELS[line.status]}</Badge>
                    </div>
                    {line.source === "coverage" && <p className="text-sm">Covering {line.coveringFor}</p>}
                    {line.status === "completed" && <p className="text-sm">Completed by {line.completedBy} for this window.</p>}
                    {line.status === "in_progress" && <p className="text-sm">{resumable ? "Your inspection is in progress." : "Someone is inspecting this line now."}</p>}
                    {!line.products.length && <p className="text-sm">No products are linked to this line.</p>}
                    {line.missedCount > 0 && (
                      <p className="text-sm"><Badge tone="Missed">Missed</Badge> <Link className="underline" to="/exceptions">{line.missedCount} window{line.missedCount > 1 ? "s" : ""} this shift</Link></p>
                    )}
                    <div className="mt-auto flex flex-wrap gap-2">
                      <Button disabled={!openable || !online} aria-expanded={selected === line.id} onClick={() => setSelected(selected === line.id ? null : line.id)}>
                        {resumable ? "Resume" : "Choose product"}
                      </Button>
                      <Button variant="outline" disabled={!d.reportSlots.length || !d.onShift} onClick={() => setReporting(line.id)}>Report reason</Button>
                    </div>
                    {selected === line.id && openable && (
                      <ul className="flex flex-col gap-2 border-t border-border/20 pt-2">
                        {line.products.map((p) => (
                          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <span><b>{p.name}</b><br />{p.templateName} · <span className="tabular-nums">{weight(p.minWeight)} – {weight(p.maxWeight)}</span></span>
                            <Button variant="outline" busy={busy} onClick={() => start(line, p)}>Start</Button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
            {reporting && <ReportReason view={d} lineId={reporting} onClose={() => setReporting(null)} />}
          </>
        )}
      </DataState>
    </>
  );
}
