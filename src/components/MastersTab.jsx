import { useState } from "react";
import { post, put } from "../lib/api.js";
import { useQuery } from "../lib/hooks.js";
import { AttributeForm, describeAttribute } from "./AttributeForm.jsx";
import { Catalog } from "./Catalog.jsx";
import { Picker } from "./Picker.jsx";
import { Badge, Button, Field, FormModal, Input, Modal, Select, Textarea, useAction } from "./ui.jsx";

function MasterForm({ item, attributes, faultTemplates, onClose }) {
  const [form, setForm] = useState({
    name: item?.name || "", bagCount: item?.bagCount || 5, faultTemplateId: item?.faultTemplateId || "",
    attributeIds: item?.attributes.map((a) => a.id) || [],
  });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  return (
    <FormModal title={item ? "Edit inspection master" : "New inspection master"} onClose={onClose} onSubmit={() => (item ? put(`/inspection-masters/${item.id}`, form) : post("/inspection-masters", form))}>
      <Field label="Name"><Input required maxLength={120} value={form.name} onChange={(e) => set({ name: e.target.value })} /></Field>
      <Field label="Required bag count (1–100)"><Input type="number" min="1" max="100" required value={form.bagCount} onChange={(e) => set({ bagCount: e.target.value })} /></Field>
      <Field label="Fault template">
        <Select required value={form.faultTemplateId} onChange={(e) => set({ faultTemplateId: e.target.value })}>
          <option value="">Choose…</option>
          {faultTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </Select>
      </Field>
      <Picker ordered label="Inspection-level checks" options={attributes} value={form.attributeIds} onChange={(attributeIds) => set({ attributeIds })} empty="Add inspection-wide attributes first." />
    </FormModal>
  );
}

function FaultForm({ item, onClose }) {
  const [name, setName] = useState(item?.name || "");
  const [sections, setSections] = useState(() =>
    item ? item.sections.map((s) => ({ key: s.id, name: s.name, items: s.items.map((i) => i.name).join("\n") }))
      : [{ key: 1, name: "", items: "" }]);
  const update = (key, patch) => setSections((list) => list.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  const submit = () => {
    const body = {
      name,
      sections: sections.map((s) => ({ name: s.name, items: s.items.split("\n").map((i) => i.trim()).filter(Boolean) })),
    };
    return item ? put(`/fault-templates/${item.id}`, body) : post("/fault-templates", body);
  };
  return (
    <FormModal title={item ? "Edit fault template" : "New fault template"} onClose={onClose} onSubmit={submit}>
      <Field label="Name"><Input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></Field>
      {sections.map((s, index) => (
        <fieldset key={s.key} className="flex flex-col gap-2 rounded-xl border border-border/40 p-3">
          <legend className="px-1 text-sm font-semibold">Section {index + 1}</legend>
          <Field label="Section name"><Input required maxLength={120} value={s.name} onChange={(e) => update(s.key, { name: e.target.value })} /></Field>
          <Field label="Defect items" hint="One per line."><Textarea required value={s.items} onChange={(e) => update(s.key, { items: e.target.value })} /></Field>
          {sections.length > 1 && <Button variant="plain" className="self-start text-red-700" onClick={() => setSections(sections.filter((x) => x.key !== s.key))}>Remove section</Button>}
        </fieldset>
      ))}
      <Button variant="outline" onClick={() => setSections([...sections, { key: Math.random(), name: "", items: "" }])}>Add section</Button>
    </FormModal>
  );
}

export default function MastersTab() {
  const attributes = useQuery("/inspection-master-attributes").data?.items || [];
  const faultTemplates = useQuery("/fault-templates").data?.items || [];
  const [preview, setPreview] = useState(null);
  const [, run] = useAction();
  return (
    <>
      <Catalog title="Inspection masters" path="/inspection-masters" noun="master" Form={MasterForm}
        formProps={{ attributes, faultTemplates }} canAdd={faultTemplates.length > 0 && attributes.length > 0}
        hint="Add an inspection-wide attribute and a fault template first."
        describe={(m) => (
          <>
            {m.active && <Badge tone="Active">Active</Badge>}
            <p>{m.bagCount} bags · {m.attributes.map((a) => a.name).join(" → ")}</p>
            <p>Faults: {faultTemplates.find((t) => t.id === m.faultTemplateId)?.name}</p>
          </>
        )}
        actions={(m) => !m.active && <Button variant="plain" onClick={() => run(() => post(`/inspection-masters/${m.id}/activate`), `${m.name} is now active.`)}>Activate</Button>} />
      <Catalog title="Inspection-wide attributes" path="/inspection-master-attributes" noun="attribute" Form={AttributeForm}
        formProps={{ path: "/inspection-master-attributes" }} describe={describeAttribute} />
      <Catalog title="Fault templates" path="/fault-templates" noun="fault template" Form={FaultForm}
        describe={(t) => `${t.sections.length} sections · ${t.sections.reduce((n, s) => n + s.items.length, 0)} defect items`}
        actions={(t) => <Button variant="plain" onClick={() => setPreview(t)}>Preview</Button>} />
      {preview && (
        <Modal title={preview.name} onClose={() => setPreview(null)}>
          {preview.sections.map((s) => (
            <section key={s.id}>
              <h3 className="font-semibold">{s.name}</h3>
              <ul className="list-disc pl-5 text-sm">{s.items.map((i) => <li key={i.id}>{i.name}</li>)}</ul>
            </section>
          ))}
        </Modal>
      )}
    </>
  );
}
