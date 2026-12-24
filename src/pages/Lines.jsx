import { useState } from "react";
import { Catalog } from "../components/Catalog.jsx";
import { Picker } from "../components/Picker.jsx";
import { Badge, Field, FormModal, Input, PageHeader, Select } from "../components/ui.jsx";
import { post, put } from "../lib/api.js";
import { useQuery, useTitle } from "../lib/hooks.js";

function LineForm({ item, products, onClose }) {
  const [form, setForm] = useState(item || { name: "", status: "active", productIds: [] });
  return (
    <FormModal title={item ? "Edit line" : "New line"} onClose={onClose} onSubmit={() => (item ? put(`/lines/${item.id}`, form) : post("/lines", form))}>
      <Field label="Name"><Input required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
      <Field label="Status">
        <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </Select>
      </Field>
      <Picker label="Allowed products" options={products} value={form.productIds} onChange={(productIds) => setForm({ ...form, productIds })} empty="No products yet. Add them on the Products page." />
    </FormModal>
  );
}

export default function Lines() {
  useTitle("Lines");
  const products = useQuery("/products").data?.items || [];
  return (
    <>
      <PageHeader title="Factory lines" />
      <Catalog path="/lines" noun="line" Form={LineForm} formProps={{ products }}
        describe={(l) => (
          <>
            <Badge tone={l.status === "active" ? "Active" : "Inactive"}>{l.status === "active" ? "Active" : "Inactive"}</Badge>
            <p className="mt-1">{l.products.map((p) => p.name).join(", ") || "No products allowed yet."}</p>
          </>
        )} />
    </>
  );
}
