import { useState } from "react";
import { Link } from "react-router";
import { Button, Check, DataState, PageHeader, Pagination, useAction } from "../components/ui.jsx";
import { post, put, query } from "../lib/api.js";
import { formatDateTime, formatDay, formatWindow, shiftName, weight } from "../lib/format.js";
import { useQuery, useTitle } from "../lib/hooks.js";

const FILTERS = [["all", "All"], ["completed", "Completed"], ["missed", "Missed"], ["reasons", "Reasons"], ["alerts", "Alerts"], ["password", "Password"]];

const linkFor = ({ type, data }) => {
  if (type === "password") return `/users?edit=${data.userId}`;
  if (type === "missed" || type === "reason") return `/exceptions?requestId=${data.exceptionId}`;
  return `/inspections?tab=all&id=${data.inspectionId}`;
};

function Details({ data }) {
  return (
    <div className="text-sm">
      {data.line && <p>{data.line} · {shiftName(data.shift)} · {formatDay(data.shiftDate)} · <span className="tabular-nums">{formatWindow(data.windowStart, data.windowEnd, data.timeZone)}</span></p>}
      {data.submitter && <p>{data.submitter}{data.email ? ` (${data.email})` : ""}{data.reason ? ` — ${data.reason}` : ""}</p>}
      {data.alerts && (
        <ul className="font-medium text-red-700 tabular-nums">
          {data.alerts.map((a) => (
            <li key={`${a.bag}-${a.attribute}`}>Bag #{a.bag}: {weight(a.value)} (allowed {weight(data.minWeight)} – {weight(data.maxWeight)})</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Notifications() {
  useTitle("Notifications");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const feed = useQuery(query("/notifications", { filter, page }), { poll: 30_000 });
  const settings = useQuery("/notifications/settings");
  const [busy, run] = useAction();
  const markRead = (body) => run(() => post("/notifications/read", body));

  return (
    <>
      <PageHeader title="Notifications" query={feed} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter notifications" className="flex flex-wrap gap-2">
          {FILTERS.map(([id, label]) => (
            <Button key={id} variant={filter === id ? "primary" : "outline"} aria-pressed={filter === id} onClick={() => { setFilter(id); setPage(1); }}>{label}</Button>
          ))}
        </div>
        <Button variant="outline" disabled={!feed.data?.unread} busy={busy} onClick={() => markRead({ all: true })}>Mark all read</Button>
      </div>
      <div className="card flex flex-wrap items-center justify-between gap-2">
        <Check label="Email notifications to administrators" checked={settings.data?.emailEnabled ?? false} disabled={!settings.data}
          onChange={(e) => run(() => put("/notifications/settings", { emailEnabled: e.target.checked }), "Email setting saved.")} />
        {settings.data && !settings.data.emailConfigured && <p className="text-sm">Email delivery is not configured on the server.</p>}
      </div>
      <DataState query={feed} isEmpty={(d) => !d.items.length} empty="No notifications.">
        {(d) => (
          <ul className="flex flex-col gap-2">
            {d.items.map((n) => (
              <li key={n.id} className={`card flex flex-wrap items-start justify-between gap-2 ${n.read ? "" : "border-l-8 border-l-muted"}`}>
                <div className="min-w-0 flex-1">
                  <h2 className={n.read ? "font-medium" : "font-bold"}>{n.title}{!n.read && <span className="ml-2 text-xs">• Unread</span>}</h2>
                  <Details data={n.data} />
                  <p className="text-xs opacity-70">{formatDateTime(n.createdAt)}</p>
                </div>
                <div className="flex gap-1">
                  {!n.read && <Button variant="plain" onClick={() => markRead({ ids: [n.id] })}>Mark read</Button>}
                  <Link className="btn btn-outline" to={linkFor(n)} onClick={() => !n.read && markRead({ ids: [n.id] })}>Open</Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </DataState>
      <Pagination data={feed.data} onPage={setPage} />
    </>
  );
}
