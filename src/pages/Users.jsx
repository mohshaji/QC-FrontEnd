import { useState } from "react";
import { useSearchParams } from "react-router";
import { DateField } from "../components/DateField.jsx";
import {
  Badge, Button, Check, Confirm, DataState, Field, FormModal, Input, PageHeader, Select, Tabs, useAction,
} from "../components/ui.jsx";
import { del, post, put, query } from "../lib/api.js";
import { formatDay, shiftName, SHIFTS } from "../lib/format.js";
import { useQuery, useTitle } from "../lib/hooks.js";
import { useSession } from "../lib/session.jsx";

const blank = { name: "", email: "", role: "operator", shift: "morning", lineIds: [], password: "", active: true, emailPassword: false };

function UserForm({ user, lines, onClose }) {
  const [form, setForm] = useState({ ...blank, ...user, shift: user ? user.shift || "" : blank.shift, password: "" });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const toggle = (id) => set({ lineIds: form.lineIds.includes(id) ? form.lineIds.filter((x) => x !== id) : [...form.lineIds, id] });
  return (
    <FormModal title={user ? `Edit ${user.name}` : "New user"} onClose={onClose} onSubmit={() => (user ? put(`/users/${user.id}`, form) : post("/users", form))}>
      <Field label="Name"><Input required maxLength={120} value={form.name} onChange={(e) => set({ name: e.target.value })} /></Field>
      <Field label="Email"><Input type="email" required value={form.email} onChange={(e) => set({ email: e.target.value })} /></Field>
      <Field label="Role">
        <Select value={form.role} onChange={(e) => set({ role: e.target.value })}>
          <option value="operator">Operator</option>
          <option value="admin">Admin</option>
        </Select>
      </Field>
      <Field label={user ? "New password (leave blank to keep)" : "Password"} hint="At least 8 characters.">
        <Input type="password" autoComplete="new-password" minLength={8} required={!user} value={form.password} onChange={(e) => set({ password: e.target.value })} />
      </Field>
      {form.password && <Check label="Email the password to this user" checked={form.emailPassword} onChange={(e) => set({ emailPassword: e.target.checked })} />}
      {form.role === "operator" && (
        <>
          <Field label="Recurring shift">
            <Select value={form.shift} onChange={(e) => set({ shift: e.target.value })}>
              <option value="">Unassigned</option>
              {Object.entries(SHIFTS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </Select>
          </Field>
          <fieldset className="flex flex-wrap gap-x-4 rounded-xl border border-border/40 p-3">
            <legend className="px-1 text-sm font-semibold">Factory lines</legend>
            {lines.map((l) => <Check key={l.id} label={l.name} checked={form.lineIds.includes(l.id)} onChange={() => toggle(l.id)} />)}
            {!lines.length && <p className="text-sm">Add factory lines first.</p>}
          </fieldset>
        </>
      )}
      <Check label="Active account" checked={form.active} onChange={(e) => set({ active: e.target.checked })} />
    </FormModal>
  );
}

function UserList() {
  const { user: me } = useSession();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [, run] = useAction();
  const users = useQuery(query("/users", { search }));
  const lines = useQuery("/lines").data?.items || [];
  // ?edit=<id> comes from a password reset notification.
  const linked = users.data?.items.find((u) => String(u.id) === params.get("edit"));
  const open = editing || linked;
  const close = () => {
    setEditing(null);
    if (params.has("edit")) setParams({}, { replace: true });
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Input type="search" aria-label="Search users" placeholder="Search by name or email" className="max-w-sm" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button onClick={() => setEditing("new")}>Add user</Button>
      </div>
      <DataState query={users} isEmpty={(d) => !d.items.length} empty="No users match.">
        {(data) => (
          <ul className="grid-cards">
            {data.items.map((u) => (
              <li key={u.id} className="card flex flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold">{u.name}</h3>
                  <Badge tone={u.active ? "Active" : "Inactive"}>{u.active ? "Active" : "Inactive"}</Badge>
                </div>
                <p className="text-sm">{u.email}</p>
                <p className="text-sm">
                  {u.role === "admin" ? "Admin" : `Operator · ${shiftName(u.shift)} · ${lines.filter((l) => u.lineIds.includes(l.id)).map((l) => l.name).join(", ") || "No lines"}`}
                </p>
                <div className="flex flex-wrap">
                  <Button variant="plain" onClick={() => setEditing(u)}>Edit</Button>
                  {u.id !== me.id && (
                    <>
                      <Button variant="plain" onClick={() => run(() => put(`/users/${u.id}`, { ...u, active: !u.active }), u.active ? "Deactivated." : "Activated.")}>
                        {u.active ? "Deactivate" : "Activate"}
                      </Button>
                      <Button variant="plain" className="text-red-700" onClick={() => setDeleting(u)}>Delete</Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </DataState>
      {open && <UserForm key={open.id || "new"} user={open === "new" ? null : open} lines={lines} onClose={close} />}
      {deleting && <Confirm title="Delete user" message={`Delete ${deleting.name}? This cannot be undone.`} success="User deleted." onConfirm={() => del(`/users/${deleting.id}`)} onClose={() => setDeleting(null)} />}
    </>
  );
}

function ShiftCover() {
  const users = useQuery("/users");
  const coverage = useQuery("/users/coverage");
  const [form, setForm] = useState({ absentUserId: "", substituteUserId: "", shiftDate: "" });
  const [removing, setRemoving] = useState(null);
  const [busy, run] = useAction();
  const operators = users.data?.items.filter((u) => u.role === "operator") || [];
  const absent = operators.find((u) => String(u.id) === form.absentUserId);

  const save = (event) => {
    event.preventDefault();
    run(() => put("/users/coverage", { ...form, shift: absent?.shift }), "Coverage saved.");
  };

  return (
    <>
      <form onSubmit={save} className="card grid gap-3 sm:grid-cols-2">
        <Field label="Absent operator" hint="Needs a shift and assigned lines.">
          <Select required value={form.absentUserId} onChange={(e) => setForm({ ...form, absentUserId: e.target.value })}>
            <option value="">Choose…</option>
            {operators.filter((u) => u.shift && u.lineIds.length).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        </Field>
        <Field label="Substitute">
          <Select required value={form.substituteUserId} onChange={(e) => setForm({ ...form, substituteUserId: e.target.value })}>
            <option value="">Choose…</option>
            {operators.filter((u) => u.active && String(u.id) !== form.absentUserId).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        </Field>
        <DateField label="Shift date" value={form.shiftDate} onChange={(shiftDate) => setForm({ ...form, shiftDate })} />
        <Field label="Shift"><Input readOnly value={absent ? SHIFTS[absent.shift] : "Set by the absent operator"} /></Field>
        <Button type="submit" busy={busy} disabled={!form.shiftDate} className="sm:col-span-2 sm:justify-self-start">Save coverage</Button>
      </form>
      <DataState query={coverage} isEmpty={(d) => !d.items.length} empty="No shift coverage saved.">
        {(data) => (
          <ul className="grid-cards">
            {data.items.map((c) => (
              <li key={c.id} className="card">
                <h3 className="font-semibold">{formatDay(c.shiftDate)} · {shiftName(c.shift)}</h3>
                <p className="text-sm">{c.substituteName} covers {c.absentName}</p>
                <Button variant="plain" className="text-red-700" onClick={() => setRemoving(c)}>Remove</Button>
              </li>
            ))}
          </ul>
        )}
      </DataState>
      {removing && <Confirm title="Remove coverage" label="Remove" message={`Remove ${removing.substituteName}'s cover for ${removing.absentName}?`} success="Coverage removed." onConfirm={() => del(`/users/coverage/${removing.id}`)} onClose={() => setRemoving(null)} />}
    </>
  );
}

export default function Users() {
  useTitle("Users");
  return (
    <>
      <PageHeader title="Users" />
      <Tabs label="Users sections" tabs={[
        { id: "users", label: "Users", content: <UserList /> },
        { id: "cover", label: "Shift Cover", content: <ShiftCover /> },
      ]} />
    </>
  );
}
