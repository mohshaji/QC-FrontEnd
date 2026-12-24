import { useState } from "react";
import { Input } from "./ui.jsx";

/** Searchable multi-select; with `ordered`, selected items can be reordered. */
export function Picker({ label, options, value, onChange, ordered, empty }) {
  const [search, setSearch] = useState("");
  const byId = new Map(options.map((o) => [o.id, o]));
  const available = options.filter((o) => !value.includes(o.id) && o.name.toLowerCase().includes(search.toLowerCase()));
  const move = (index, delta) => {
    const next = [...value];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    onChange(next);
  };
  return (
    <fieldset className="flex flex-col gap-2 rounded-xl border border-border/40 p-3">
      <legend className="px-1 text-sm font-semibold">{label}</legend>
      {!value.length && <p className="text-sm opacity-75">Nothing selected yet.</p>}
      <ol className="flex flex-col gap-1">
        {value.map((id, index) => (
          <li key={id} className="flex items-center gap-1 rounded-lg border border-border/30 px-3 py-1 text-sm">
            <span className="min-w-0 flex-1 break-words">{ordered ? `${index + 1}. ` : ""}{byId.get(id)?.name}</span>
            {ordered && (
              <>
                <button type="button" className="btn btn-plain" disabled={!index} onClick={() => move(index, -1)} aria-label={`Move ${byId.get(id)?.name} up`}>↑</button>
                <button type="button" className="btn btn-plain" disabled={index === value.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${byId.get(id)?.name} down`}>↓</button>
              </>
            )}
            <button type="button" className="btn btn-plain" onClick={() => onChange(value.filter((v) => v !== id))}>Remove</button>
          </li>
        ))}
      </ol>
      {options.length ? (
        <>
          <Input type="search" aria-label={`Search ${label}`} placeholder="Search to add…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <ul className="flex max-h-44 flex-wrap gap-2 overflow-y-auto">
            {available.map((o) => (
              <li key={o.id}>
                <button type="button" className="btn btn-outline" onClick={() => onChange([...value, o.id])}>+ {o.name}</button>
              </li>
            ))}
            {!available.length && <li className="text-sm opacity-75">No more matches.</li>}
          </ul>
        </>
      ) : (
        <p className="text-sm">{empty}</p>
      )}
    </fieldset>
  );
}
