import { formatDateTime, formatDay, formatWindow, shiftName } from "../lib/format.js";
import { useQuery } from "../lib/hooks.js";
import { DateField } from "./DateField.jsx";
import { Facts } from "./InspectionDetail.jsx";
import { Badge, Field, Select, Textarea } from "./ui.jsx";

export const REASONS = ["Breakdown", "Warehouse not found", "Others"];

export function ReasonFields({ value, onChange }) {
  return (
    <>
      <Field label="Reason">
        <Select required value={value.reason} onChange={(e) => onChange({ ...value, reason: e.target.value })}>
          <option value="">Choose a reason</option>
          {REASONS.map((r) => <option key={r}>{r}</option>)}
        </Select>
      </Field>
      <Field label={value.reason === "Others" ? "Explanation (required)" : "Explanation (optional)"}>
        <Textarea maxLength={2000} required={value.reason === "Others"} value={value.explanation} onChange={(e) => onChange({ ...value, explanation: e.target.value })} />
      </Field>
    </>
  );
}

export function ReasonFilters({ filters, onChange }) {
  const lines = useQuery("/exceptions/lines").data?.items || [];
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Line">
        <Select value={filters.lineId} onChange={(e) => onChange({ ...filters, lineId: e.target.value, page: 1 })}>
          <option value="">All lines</option>
          {lines.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </Select>
      </Field>
      <DateField label="Shift date" value={filters.date} onChange={(date) => onChange({ ...filters, date, page: 1 })} />
    </div>
  );
}

export function ReasonFacts({ item }) {
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Badge>{item.status}</Badge>
        {item.missed && item.status !== "Missed" && <Badge tone="Missed">{item.status === "Approved" ? "Missed (excused)" : "Missed"}</Badge>}
        {item.inspectionId && <Badge tone="Completed">Completed later</Badge>}
      </div>
      <Facts items={[
        ["Line", item.line], ["Shift", shiftName(item.shift)], ["Date", formatDay(item.shiftDate)],
        ["Window", formatWindow(item.slotStart, item.slotEnd, item.timeZone)],
        ...(item.reason ? [["Submitted by", item.submitter], ["Submitted", formatDateTime(item.submittedAt, item.timeZone)], ["Reason", item.reason]] : []),
        ...(item.reviewer ? [["Reviewed by", item.reviewer], ["Reviewed", formatDateTime(item.reviewedAt, item.timeZone)]] : []),
      ]} />
      {item.explanation && <p className="text-sm break-words whitespace-pre-wrap"><b>Explanation:</b> {item.explanation}</p>}
      {item.reviewNotes && <p className="text-sm break-words whitespace-pre-wrap"><b>Review notes:</b> {item.reviewNotes}</p>}
    </>
  );
}

export function ReasonCard({ item, action, onAction }) {
  return (
    <li className="card flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold">{item.line}</h3>
        <Badge>{item.status}</Badge>
      </div>
      <p className="text-sm tabular-nums">
        {shiftName(item.shift)} · {formatDay(item.shiftDate)} · {formatWindow(item.slotStart, item.slotEnd, item.timeZone)}
      </p>
      {item.reason && <p className="text-sm">{item.reason} — {item.submitter}</p>}
      {item.explanation && <p className="line-clamp-3 text-sm opacity-80">{item.explanation}</p>}
      <button type="button" className="btn btn-outline self-start" onClick={() => onAction(item)}>{action}</button>
    </li>
  );
}
