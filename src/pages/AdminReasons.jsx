import { useState } from "react";
import { useSearchParams } from "react-router";
import { ReasonCard, ReasonFacts, ReasonFilters } from "../components/Reasons.jsx";
import { Button, DataState, Field, Modal, PageHeader, Pagination, Tabs, Textarea, useAction } from "../components/ui.jsx";
import { put, query } from "../lib/api.js";
import { useQuery, useTitle } from "../lib/hooks.js";

function List({ view }) {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState({ lineId: "", date: "", page: 1 });
  const list = useQuery(query("/exceptions", { view, ...filters }), { poll: 60_000 });
  return (
    <>
      <ReasonFilters filters={filters} onChange={setFilters} />
      <DataState query={list} isEmpty={(d) => !d.items.length} empty={view === "pending" ? "Nothing is waiting for review." : "No reviewed requests."}>
        {(d) => (
          <ul className="grid-cards">
            {d.items.map((item) => (
              <ReasonCard key={item.id} item={item} action={view === "pending" ? "Review" : "View details"}
                onAction={() => setParams({ tab: params.get("tab") || view, requestId: item.id })} />
            ))}
          </ul>
        )}
      </DataState>
      <Pagination data={list.data} onPage={(page) => setFilters({ ...filters, page })} />
    </>
  );
}

function Detail({ id, onClose }) {
  const detail = useQuery(`/exceptions/${encodeURIComponent(id)}`);
  const [notes, setNotes] = useState("");
  const [busy, run] = useAction();
  const decide = async (status) => {
    if (await run(() => put(`/exceptions/${id}/review`, { status, notes }), `Request ${status.toLowerCase()}.`)) onClose();
  };
  return (
    <Modal title="Inspection reason" onClose={onClose} wide>
      <DataState query={detail}>
        {(item) => (
          <>
            <ReasonFacts item={item} />
            {!item.reason && <p className="text-sm">No reason has been submitted for this missed window yet.</p>}
            {item.status === "Pending" && (
              <>
                <Field label="Review notes (optional)"><Textarea maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
                <div className="flex justify-end gap-2">
                  <Button variant="danger" busy={busy} onClick={() => decide("Rejected")}>Reject</Button>
                  <Button busy={busy} onClick={() => decide("Approved")}>Approve</Button>
                </div>
              </>
            )}
          </>
        )}
      </DataState>
    </Modal>
  );
}

export default function AdminReasons() {
  useTitle("Inspection Reasons");
  const [params, setParams] = useSearchParams();
  const id = params.get("requestId");
  return (
    <>
      <PageHeader title="Inspection Reasons" />
      <Tabs label="Review status" tabs={[
        { id: "pending", label: "Pending review", content: <List view="pending" /> },
        { id: "reviewed", label: "Reviewed", content: <List view="reviewed" /> },
      ]} />
      {id && <Detail key={id} id={id} onClose={() => setParams({ tab: params.get("tab") || "pending" })} />}
    </>
  );
}
