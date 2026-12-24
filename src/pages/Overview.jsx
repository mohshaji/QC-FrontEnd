import { useState } from "react";
import { Link } from "react-router";
import { DateField } from "../components/DateField.jsx";
import { InspectionDetail, InspectionList } from "../components/InspectionDetail.jsx";
import { DataState, PageHeader, Pagination } from "../components/ui.jsx";
import { query } from "../lib/api.js";
import { useQuery, useTitle } from "../lib/hooks.js";

export default function Overview() {
  useTitle("Shift Overview");
  const [filters, setFilters] = useState({ from: "", to: "", page: 1 });
  const [open, setOpen] = useState(null);
  const results = useQuery(query("/inspections", filters));
  return (
    <>
      <PageHeader title="Shift Overview" query={results} />
      <div className="flex flex-wrap items-end gap-3">
        <DateField label="From" value={filters.from} onChange={(from) => setFilters({ ...filters, from, page: 1 })} />
        <DateField label="To" value={filters.to} onChange={(to) => setFilters({ ...filters, to, page: 1 })} />
        <Link to="/start" className="btn btn-primary ml-auto">Start Inspection</Link>
      </div>
      <DataState query={results} isEmpty={(d) => !d.items.length} empty="You have no completed inspections for these dates.">
        {(d) => <InspectionList items={d.items} onOpen={setOpen} />}
      </DataState>
      <Pagination data={results.data} onPage={(page) => setFilters({ ...filters, page })} />
      {open && <InspectionDetail id={open} onClose={() => setOpen(null)} />}
    </>
  );
}
