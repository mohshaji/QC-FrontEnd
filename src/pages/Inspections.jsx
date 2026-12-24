import { useState } from "react";
import { useSearchParams } from "react-router";
import { DateField } from "../components/DateField.jsx";
import { InspectionDetail, InspectionList } from "../components/InspectionDetail.jsx";
import MastersTab from "../components/MastersTab.jsx";
import { DataState, Field, Input, PageHeader, Pagination, Select, Tabs } from "../components/ui.jsx";
import { query } from "../lib/api.js";
import { formatWindow, weight } from "../lib/format.js";
import { useQuery, useTitle } from "../lib/hooks.js";

function Overview({ onOpen }) {
  const summary = useQuery("/inspections/summary", { poll: 60_000 });
  return (
    <DataState query={summary}>
      {(d) => (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["Inspections today", d.count], ["Total bags", d.totalBags],
              ["Current timeframe", formatWindow(d.slot.start, d.slot.end, d.timeZone)], ["Flagged issues", d.flagged],
            ].map(([label, value]) => (
              <div key={label} className="card">
                <dt className="text-sm">{label}</dt>
                <dd className="text-2xl font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <h2 className="text-lg font-semibold">Today’s results</h2>
          {d.items.length ? <InspectionList items={d.items} onOpen={onOpen} /> : <p className="card py-8 text-center text-sm">No inspections yet today.</p>}
        </>
      )}
    </DataState>
  );
}

function All({ onOpen }) {
  const [filters, setFilters] = useState({ search: "", size: "", from: "", to: "", faulty: "", page: 1 });
  const results = useQuery(query("/inspections", filters));
  const set = (patch) => setFilters((f) => ({ ...f, page: 1, ...patch }));
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Field label="Inspector"><Input type="search" value={filters.search} onChange={(e) => set({ search: e.target.value })} /></Field>
        <Field label="Product size">
          <Select value={filters.size} onChange={(e) => set({ size: e.target.value })}>
            <option value="">All sizes</option>
            {results.data?.sizes.map((s) => <option key={s} value={s}>{weight(s)}</option>)}
          </Select>
        </Field>
        <DateField label="From" value={filters.from} onChange={(from) => set({ from })} />
        <DateField label="To" value={filters.to} onChange={(to) => set({ to })} />
        <Field label="Result">
          <Select value={filters.faulty} onChange={(e) => set({ faulty: e.target.value })}>
            <option value="">All</option>
            <option value="true">Faulty</option>
            <option value="false">Not Faulty</option>
          </Select>
        </Field>
      </div>
      <DataState query={results} isEmpty={(d) => !d.items.length} empty="No inspections match these filters.">
        {(d) => <InspectionList items={d.items} onOpen={onOpen} />}
      </DataState>
      <Pagination data={results.data} onPage={(page) => setFilters({ ...filters, page })} />
    </>
  );
}

export default function Inspections() {
  useTitle("Inspections");
  const [params, setParams] = useSearchParams();
  const open = (id) => setParams({ tab: params.get("tab") || "overview", id });
  return (
    <>
      <PageHeader title="Inspections" />
      <Tabs label="Inspection sections" tabs={[
        { id: "overview", label: "Overview", content: <Overview onOpen={open} /> },
        { id: "all", label: "All inspections", content: <All onOpen={open} /> },
        { id: "masters", label: "Inspection Master", content: <MastersTab /> },
      ]} />
      {params.get("id") && <InspectionDetail id={params.get("id")} onClose={() => setParams({ tab: params.get("tab") || "overview" })} />}
    </>
  );
}
