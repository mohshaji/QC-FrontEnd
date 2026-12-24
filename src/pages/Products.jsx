import { useState } from "react";
import { AttributeForm, describeAttribute } from "../components/AttributeForm.jsx";
import { Catalog } from "../components/Catalog.jsx";
import { Picker } from "../components/Picker.jsx";
import { Field, FormModal, Input, PageHeader, Select, Tabs } from "../components/ui.jsx";
import { post, put } from "../lib/api.js";
import { weight } from "../lib/format.js";
import { useQuery, useTitle } from "../lib/hooks.js";

function ProductForm({ item, templates, onClose }) {
  const [form, setForm] = useState(item || { name: "", nominalWeight: "", minWeight: "", maxWeight: "", templateId: "" });
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  return (
    <FormModal title={item ? "Edit product" : "New product"} onClose={onClose} onSubmit={() => (item ? put(`/products/${item.id}`, form) : post("/products", form))}>
      <Field label="Name"><Input required maxLength={160} {...field("name")} /></Field>
      <Field label="Nominal weight (LB)"><Input type="number" step="any" min="0.001" required inputMode="decimal" {...field("nominalWeight")} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Minimum (LB)"><Input type="number" step="any" min="0" required inputMode="decimal" {...field("minWeight")} /></Field>
        <Field label="Maximum (LB)"><Input type="number" step="any" min={form.minWeight || 0} required inputMode="decimal" {...field("maxWeight")} /></Field>
      </div>
      <Field label="Product template">
        <Select required {...field("templateId")}>
          <option value="">Choose…</option>
          {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </Select>
      </Field>
    </FormModal>
  );
}

function TemplateForm({ item, attributes, onClose }) {
  const [name, setName] = useState(item?.name || "");
  const [attributeIds, setIds] = useState(item?.attributes.map((a) => a.id) || []);
  const body = { name, attributeIds };
  return (
    <FormModal title={item ? "Edit template" : "New template"} onClose={onClose} onSubmit={() => (item ? put(`/inspection-templates/${item.id}`, body) : post("/inspection-templates", body))}>
      <Field label="Name"><Input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Picker ordered label="Per-bag attributes" options={attributes} value={attributeIds} onChange={setIds} empty="Add per-bag attributes first." />
    </FormModal>
  );
}

function ProductsTab() {
  const templates = useQuery("/inspection-templates").data?.items || [];
  return (
    <Catalog path="/products" noun="product" Form={ProductForm} formProps={{ templates }} canAdd={templates.length > 0} hint="Create a product template first."
      describe={(p) => (
        <p className="tabular-nums">
          {weight(p.nominalWeight)} nominal · {weight(p.minWeight)} – {weight(p.maxWeight)}<br />Template: {p.templateName}
        </p>
      )} />
  );
}

function TemplatesTab() {
  const attributes = useQuery("/inspection-attributes").data?.items || [];
  return (
    <>
      <Catalog title="Product templates" path="/inspection-templates" noun="template" Form={TemplateForm} formProps={{ attributes }}
        describe={(t) => `Version ${t.version} · ${t.attributes.map((a) => a.name).join(" → ")}`} />
      <Catalog title="Per-bag attributes" path="/inspection-attributes" noun="attribute" Form={AttributeForm}
        formProps={{ path: "/inspection-attributes", weights: true }} describe={describeAttribute} />
    </>
  );
}

export default function Products() {
  useTitle("Products");
  return (
    <>
      <PageHeader title="Products" />
      <Tabs label="Product sections" tabs={[
        { id: "products", label: "Products", content: <ProductsTab /> },
        { id: "templates", label: "Product Templates", content: <TemplatesTab /> },
      ]} />
    </>
  );
}
