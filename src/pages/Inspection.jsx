import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useToast } from "../components/Toast.jsx";
import { Button, Confirm, Field, Input, Notice, PageHeader, Textarea, useAction } from "../components/ui.jsx";
import { post } from "../lib/api.js";
import { currentDraft, deleteDraft, saveDraft } from "../lib/drafts.js";
import { formatDay, formatWindow, shiftName, uuid, weight } from "../lib/format.js";
import { useOnline, useTitle } from "../lib/hooks.js";
import { useSession } from "../lib/session.jsx";

const hasAnswers = (d) =>
  Boolean(d.comments || Object.keys(d.inspection).length || Object.keys(d.faults).length || d.bags.some((b) => b.number || Object.keys(b.values).length));

function Control({ attribute, name, value, onChange, product }) {
  if (attribute.type === "yesno") {
    return (
      <fieldset className="flex flex-col gap-1 text-sm font-medium">
        <legend className="mb-1">{attribute.name}</legend>
        <div className="flex gap-2">
          {["yes", "no"].map((option) => (
            <label key={option} className={`flex h-14 flex-1 items-center justify-center gap-2 rounded-xl border ${value === option ? "border-primary bg-primary text-on-primary" : "border-border/60"}`}>
              <input type="radio" name={name} required checked={value === option} onChange={() => onChange(option)} />
              {option === "yes" ? "Yes" : "No"}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  const out = attribute.isWeight && value !== "" && value !== undefined && (Number(value) < product.minWeight || Number(value) > product.maxWeight);
  return (
    <Field label={attribute.isWeight ? `${attribute.name} (LB)` : attribute.name}>
      <Input type="number" step="any" inputMode="decimal" required min={attribute.isWeight ? 0 : undefined} value={value ?? ""} aria-invalid={out} className={out ? "border-2 border-red-700" : ""} onChange={(e) => onChange(e.target.value)} />
      {out && <span role="status" className="text-xs font-semibold text-red-700">⚠ Outside {weight(product.minWeight)} – {weight(product.maxWeight)}</span>}
    </Field>
  );
}

function payload(draft) {
  const items = draft.definition.faultTemplate.sections.flatMap((s) => s.items);
  return {
    id: draft.inspectionId,
    lineId: draft.lineId,
    productId: draft.productId,
    slotStart: draft.slotStart,
    token: draft.token,
    definitionHash: draft.definitionHash,
    comments: draft.comments,
    answers: {
      inspection: draft.inspection,
      bags: draft.bags.map((b) => ({ number: Number(b.number), values: b.values })),
      faults: Object.fromEntries(items.map((i) => [i.id, draft.faults[i.id]?.na ? null : Number(draft.faults[i.id]?.value)])),
    },
  };
}

export default function Inspection() {
  useTitle("Inspection");
  const { user } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const online = useOnline();
  const [draft, setDraft] = useState(null);
  const [restored, setRestored] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [problem, setProblem] = useState("");
  const [dismissing, setDismissing] = useState(false);
  const [busy, run] = useAction();
  const checked = useRef(false);
  const top = useRef(null);
  const fallback = location.state?.draft;

  const leave = async (old, message, tone = "error") => {
    await deleteDraft(old).catch(() => {});
    if (message) toast(message, tone);
    navigate("/start", { replace: true });
  };

  /** A submission may have been saved even though the response never arrived. */
  const recover = async (old) => {
    if (!old.attempted) return false;
    try {
      await post("/inspections", old.attempted);
    } catch (error) {
      if (error.code === "network") throw error;
      return false;
    }
    await leave(old, "Your earlier inspection was saved.", "success");
    return true;
  };

  useEffect(() => {
    let live = true;
    currentDraft(user.id)
      .catch(() => {
        setStorageError(true);
        return fallback || null;
      })
      .then((found) => {
        const next = found || fallback;
        if (!live) return;
        if (!next || next.userId !== user.id) navigate("/start", { replace: true });
        else {
          setRestored(hasAnswers(next));
          setDraft(next);
        }
      });
    return () => {
      live = false;
    };
  }, [user.id, fallback, navigate]);

  // Re-checks the window, reservation and definition once a connection is available.
  useEffect(() => {
    if (!online) checked.current = false; // check again after reconnecting
    if (!draft || !online || checked.current) return;
    checked.current = true;
    (async () => {
      try {
        if (draft.slotEnd <= new Date().toISOString()) {
          if (!(await recover(draft))) await leave(draft, "That inspection window has ended. The draft was discarded.");
          return;
        }
        const started = await post("/inspection-slots/start", { lineId: draft.lineId, productId: draft.productId, token: draft.token });
        if (started.slot.start !== draft.slotStart) {
          await leave(draft, "That inspection window has ended. The draft was discarded.");
        } else if (started.definitionHash !== draft.definitionHash) {
          await leave(draft, "The inspection form changed. Start again to use the new form.");
        } else {
          setDraft((d) => ({ ...d, token: started.token }));
        }
      } catch (error) {
        if (error.code === "network" || error.status >= 500) {
          setProblem(error.message);
        } else if (!(await recover(draft).catch(() => false))) {
          await leave(draft, error.message);
        }
      }
    })();
  });

  useEffect(() => {
    if (draft) saveDraft(draft).then(() => setStorageError(false), () => setStorageError(true));
  }, [draft]);

  if (!draft) return <p role="status" className="py-10 text-center text-sm">Loading your inspection…</p>;

  const { definition, step } = draft;
  const { product, template, master, faultTemplate, line } = definition;
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const setBag = (index, patch) => setDraft((d) => ({ ...d, bags: d.bags.map((b, i) => (i === index ? { ...b, ...patch } : b)) }));
  const setFault = (id, patch) => setDraft((d) => ({ ...d, faults: { ...d.faults, [id]: { value: "", na: false, ...d.faults[id], ...patch } } }));
  const goTo = (next) => {
    set({ step: next });
    top.current?.scrollIntoView();
  };
  const duplicates = new Set(draft.bags.map((b) => b.number).filter((n, i, all) => n && all.indexOf(n) !== i));
  const items = faultTemplate.sections.flatMap((s) => s.items);
  const total = items.reduce((sum, i) => sum + (draft.faults[i.id]?.na ? 0 : Number(draft.faults[i.id]?.value) || 0), 0);

  const submit = async (event) => {
    event.preventDefault();
    setProblem("");
    if (step === 1) {
      if (duplicates.size) setProblem("Bag numbers must be unique.");
      else goTo(2);
      return;
    }
    if (!draft.comments.trim()) {
      setProblem("Comments are required.");
      return;
    }
    const body = payload({ ...draft, inspectionId: draft.inspectionId || uuid() });
    const pending = { ...draft, inspectionId: body.id, attempted: body };
    setDraft(pending);
    await saveDraft(pending).catch(() => setStorageError(true));
    await run(async () => {
      try {
        await post("/inspections", body);
      } catch (error) {
        setProblem(error.message);
        if (["stale", "expired", "completed", "ineligible", "busy", "duplicate"].includes(error.code) || error.status === 403) {
          await leave(pending, error.message);
          return;
        }
        throw error;
      }
      await leave(pending, "Inspection saved.", "success");
    });
  };

  const dismiss = async () => {
    await post("/inspection-slots/release", { lineId: draft.lineId, slotStart: draft.slotStart, token: draft.token });
    await leave(draft);
  };

  return (
    <>
      <div ref={top} />
      <PageHeader title={step === 1 ? "Step 1 of 2: Bag checks" : "Step 2 of 2: Fault checks"}>
        <Button variant="outline" onClick={() => setDismissing(true)}>Dismiss</Button>
      </PageHeader>
      <dl className="card grid grid-cols-2 gap-2 text-sm sm:grid-cols-5">
        {[
          ["Inspector", user.name], ["Line", line.name],
          ["Shift", `${shiftName(draft.slot.shift)} · ${formatDay(draft.slot.shiftDate)}`],
          ["Window", formatWindow(draft.slotStart, draft.slotEnd, draft.slot.timeZone)],
          ["Product", `${product.name} (${weight(product.minWeight)} – ${weight(product.maxWeight)})`],
        ].map(([label, value]) => (
          <div key={label}><dt className="text-xs opacity-70">{label}</dt><dd className="font-medium">{value}</dd></div>
        ))}
      </dl>
      {restored && <Notice>Your saved draft was restored.</Notice>}
      {storageError && <Notice tone="error">This device cannot store drafts. Keep this page open until you save.</Notice>}
      {problem && <Notice tone="error">{problem}</Notice>}

      <form onSubmit={submit} className="flex flex-col gap-4">
        {step === 1 ? (
          <>
            <section className="card flex flex-col gap-3">
              <h2 className="font-semibold">Inspection checks</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {master.attributes.map((a) => (
                  <Control key={a.id} attribute={a} name={`check-${a.id}`} product={product} value={draft.inspection[a.id]} onChange={(v) => set({ inspection: { ...draft.inspection, [a.id]: v } })} />
                ))}
              </div>
            </section>
            <ul className="grid-cards">
              {draft.bags.map((bag, index) => (
                <li key={index} className="card flex flex-col gap-3">
                  <h2 className="font-semibold">Bag {index + 1} of {master.bagCount}</h2>
                  <Field label="Bag number">
                    <Input type="number" min="1" step="1" inputMode="numeric" required value={bag.number} onChange={(e) => setBag(index, { number: e.target.value })} />
                    {duplicates.has(bag.number) && <span className="text-xs font-semibold text-red-700">This number is already used.</span>}
                  </Field>
                  {template.attributes.map((a) => (
                    <Control key={a.id} attribute={a} name={`bag-${index}-${a.id}`} product={product} value={bag.values[a.id]} onChange={(v) => setBag(index, { values: { ...bag.values, [a.id]: v } })} />
                  ))}
                </li>
              ))}
            </ul>
            <Button type="submit" className="self-end">Next: Fault checks</Button>
          </>
        ) : (
          <>
            <p className="text-sm tabular-nums"><b>Total defects:</b> {total} · <b>Packages inspected:</b> {master.bagCount}</p>
            {faultTemplate.sections.map((section) => (
              <fieldset key={section.id} className="card flex flex-col gap-3">
                <legend className="px-1 font-semibold">{section.name}</legend>
                {section.items.map((item) => {
                  const fault = draft.faults[item.id] || { value: "", na: false };
                  return (
                    <div key={item.id} className="flex flex-wrap items-center gap-3">
                      <label htmlFor={`fault-${item.id}`} className="min-w-40 flex-1 text-sm font-medium">{item.name}</label>
                      <Input id={`fault-${item.id}`} type="number" min="0" step="1" inputMode="numeric" className="max-w-32" required={!fault.na} disabled={fault.na} value={fault.na ? "" : fault.value} onChange={(e) => setFault(item.id, { value: e.target.value })} />
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" className="size-5 accent-primary" checked={fault.na} onChange={(e) => setFault(item.id, { na: e.target.checked })} />
                        N/A<span className="sr-only"> for {item.name}</span>
                      </label>
                    </div>
                  );
                })}
              </fieldset>
            ))}
            <Field label="Comments (required)"><Textarea required maxLength={2000} value={draft.comments} onChange={(e) => set({ comments: e.target.value })} /></Field>
            {!online && <Notice tone="error">Reconnect to save. Your answers are kept on this device.</Notice>}
            <div className="flex justify-between gap-2">
              <Button variant="outline" onClick={() => goTo(1)}>Back</Button>
              <Button type="submit" busy={busy} disabled={!online}>Save inspection</Button>
            </div>
          </>
        )}
      </form>
      {dismissing && <Confirm title="Dismiss inspection" label="Dismiss" message="Discard everything entered and free this line for others?" onConfirm={dismiss} onClose={() => setDismissing(false)} />}
    </>
  );
}
