import { formatDateTime, formatDay, formatWindow, shiftName, weight } from "../lib/format.js";
import { useQuery } from "../lib/hooks.js";
import { Badge, DataState, Modal } from "./ui.jsx";

const display = (value) => (value === "yes" ? "Yes" : value === "no" ? "No" : value);

export function Facts({ items }) {
  return (
    <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0 break-words">
          <dt className="text-xs opacity-70">{label}</dt>
          <dd className="font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Detail({ record }) {
  const { definition: d } = record;
  const range = `${weight(d.product.minWeight)} – ${weight(d.product.maxWeight)}`;
  return (
    <>
      <div className="flex gap-2"><Badge tone={record.flagged ? "Faulty" : "Completed"}>{record.flagged ? "Faulty" : "Not Faulty"}</Badge></div>
      <Facts items={[
        ["Inspector", record.inspector], ["Line", record.line], ["Product", record.product],
        ["Shift", `${shiftName(record.shift)} · ${formatDay(record.shiftDate)}`],
        ["Window", formatWindow(record.slotStart, record.slotEnd, record.timeZone)],
        ["Saved", formatDateTime(record.createdAt, record.timeZone)],
        ["Allowed weight", range], ["Template", `${d.template.name} v${d.template.version}`],
        ["Master", `${d.master.name} v${d.master.version}`],
      ]} />

      <section>
        <h3 className="mb-1 font-semibold">Inspection checks</h3>
        <ul className="text-sm">
          {d.master.attributes.map((a) => {
            const check = record.checks.find((c) => c.attributeId === a.id);
            return (
              <li key={a.id} className={`flex justify-between gap-3 border-b border-border/15 py-1 ${check?.exception ? "font-semibold text-red-700" : ""}`}>
                <span>{a.name}</span><span>{display(check?.value)}{check?.exception ? " ⚠" : ""}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h3 className="mb-1 font-semibold">Bag checks</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm tabular-nums">
            <thead>
              <tr className="border-b border-border/40">
                <th scope="col" className="py-1 pr-3">Bag</th>
                {d.template.attributes.map((a) => <th scope="col" key={a.id} className="py-1 pr-3">{a.name}{a.isWeight ? " (LB)" : ""}</th>)}
              </tr>
            </thead>
            <tbody>
              {record.bags.map((bag) => (
                <tr key={bag.number} className="border-b border-border/15">
                  <th scope="row" className="py-1 pr-3">#{bag.number}</th>
                  {d.template.attributes.map((a) => {
                    const bad = bag.exceptions.includes(a.id);
                    return (
                      <td key={a.id} className={`py-1 pr-3 ${bad ? "bg-red-100 font-semibold text-red-800" : ""}`}>
                        {display(bag.values[a.id])}{bad ? (a.isWeight ? " ⚠ out of range" : " ⚠") : ""}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="mb-1 font-semibold">Defects · total {record.totalFaults} · packages inspected {record.bagCount}</h3>
        {d.faultTemplate.sections.map((s) => (
          <div key={s.id} className="mb-2 text-sm">
            <h4 className="font-medium">{s.name}</h4>
            <ul>
              {s.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3 border-b border-border/15 py-1">
                  <span>{item.name}</span><span className="tabular-nums">{record.faults[item.id] ?? "N/A"}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <section>
        <h3 className="mb-1 font-semibold">Comments</h3>
        <p className="text-sm break-words whitespace-pre-wrap">{record.comments}</p>
      </section>
    </>
  );
}

export function InspectionDetail({ id, onClose }) {
  const query = useQuery(`/inspections/${encodeURIComponent(id)}`);
  return (
    <Modal title="Inspection result" onClose={onClose} wide>
      <DataState query={query}>{(record) => <Detail record={record} />}</DataState>
    </Modal>
  );
}

export function InspectionList({ items, onOpen }) {
  return (
    <ul className="grid-cards">
      {items.map((r) => (
        <li key={r.id} className="card flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold">{r.line} · {r.product}</h3>
            <Badge tone={r.flagged ? "Faulty" : "Completed"}>{r.flagged ? "Faulty" : "Not Faulty"}</Badge>
          </div>
          <p className="text-sm">{r.inspector}</p>
          <p className="text-sm tabular-nums">
            {formatDay(r.shiftDate)} · {formatWindow(r.slotStart, r.slotEnd, r.timeZone)} · {r.bagCount} bags · {r.totalFaults} defects
          </p>
          <button type="button" className="btn btn-outline self-start" onClick={() => onOpen(r.id)}>View result</button>
        </li>
      ))}
    </ul>
  );
}
