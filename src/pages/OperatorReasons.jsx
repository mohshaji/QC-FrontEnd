import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { ReasonCard, ReasonFacts, ReasonFields, ReasonFilters } from "../components/Reasons.jsx";
import { DataState, FormModal, Modal, PageHeader, Pagination, Tabs } from "../components/ui.jsx";
import { post, query } from "../lib/api.js";
import { useQuery, useTitle } from "../lib/hooks.js";

function List({ missed }) {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState({ lineId: "", date: "", page: 1 });
  const list = useQuery(query(missed ? "/exceptions/missed" : "/exceptions", filters), { poll: 60_000 });
  const data = list.data;

  // Submitting the last item on a later page returns to the previous one.
  useEffect(() => {
    if (data && !data.items.length && data.page > 1) setFilters((f) => ({ ...f, page: data.page - 1 }));
  }, [data]);

  return (
    <>
      <ReasonFilters filters={filters} onChange={setFilters} />
      <DataState query={list} isEmpty={(d) => !d.items.length} empty={missed ? "No missed inspections are waiting for a reason." : "No submitted reasons."}>
        {(d) => (
          <ul className="grid-cards">
            {d.items.map((item) => (
              <ReasonCard key={item.id} item={item} action={missed ? "Submit reason" : "View details"}
                onAction={() => setParams({ tab: params.get("tab") || "missed", requestId: item.id })} />
            ))}
          </ul>
        )}
      </DataState>
      <Pagination data={data} onPage={(page) => setFilters({ ...filters, page })} />
    </>
  );
}

function Explain({ item, onClose }) {
  const [form, setForm] = useState({ reason: "", explanation: "" });
  return (
    <FormModal title="Submit reason" submitLabel="Submit" success="Reason submitted for review." onClose={onClose}
      onSubmit={() => post("/exceptions", { exceptionId: item.id, ...form })}>
      <ReasonFacts item={item} />
      <ReasonFields value={form} onChange={setForm} />
    </FormModal>
  );
}

function Request({ id, onClose }) {
  const detail = useQuery(`/exceptions/${encodeURIComponent(id)}`);
  // Keep the first loaded state so a refetch after submitting does not swap dialogs.
  const [first, setFirst] = useState(null);
  if (!first && detail.data) setFirst(detail.data);
  if (first && !first.reason && !first.inspectionId) return <Explain item={first} onClose={onClose} />;
  return (
    <Modal title="Inspection reason" onClose={onClose}>
      <DataState query={detail}>{(item) => <ReasonFacts item={item} />}</DataState>
    </Modal>
  );
}

export default function OperatorReasons() {
  useTitle("Inspection Reasons");
  const [params, setParams] = useSearchParams();
  const id = params.get("requestId");
  return (
    <>
      <PageHeader title="Inspection Reasons" />
      <Tabs label="Reason lists" tabs={[
        { id: "missed", label: "Missed inspections", content: <List missed /> },
        { id: "submitted", label: "Submitted Reasons", content: <List /> },
      ]} />
      {id && <Request key={id} id={id} onClose={() => setParams({ tab: params.get("tab") || "missed" })} />}
    </>
  );
}
