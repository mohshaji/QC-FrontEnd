import { useState } from "react";
import { del } from "../lib/api.js";
import { useQuery } from "../lib/hooks.js";
import { Button, Confirm, DataState } from "./ui.jsx";

/** List with add, edit and confirmed delete for one REST collection. */
export function Catalog({ title, path, noun, describe, Form, formProps, actions, canAdd = true, hint }) {
  const list = useQuery(path);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {title && <h2 className="text-lg font-semibold">{title}</h2>}
        <Button disabled={!canAdd} onClick={() => setEditing("new")}>Add {noun}</Button>
      </div>
      {!canAdd && <p className="text-sm">{hint}</p>}
      <DataState query={list} isEmpty={(d) => !d.items.length} empty={`No ${noun}s yet.`}>
        {(data) => (
          <ul className="grid-cards">
            {data.items.map((item) => (
              <li key={item.id} className="card flex flex-col gap-1">
                <h3 className="font-semibold">{item.name}</h3>
                <div className="text-sm">{describe(item)}</div>
                <div className="mt-auto flex flex-wrap">
                  {actions?.(item)}
                  <Button variant="plain" onClick={() => setEditing(item)}>Edit</Button>
                  <Button variant="plain" className="text-red-700" onClick={() => setDeleting(item)}>Delete</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </DataState>
      {editing && <Form {...formProps} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {deleting && <Confirm title={`Delete ${noun}`} message={`Delete "${deleting.name}"? This cannot be undone.`} success="Deleted." onConfirm={() => del(`${path}/${deleting.id}`)} onClose={() => setDeleting(null)} />}
    </section>
  );
}
