import { useState } from "react";
import { post, put } from "../lib/api.js";
import { Check, Field, FormModal, Input, Select } from "./ui.jsx";

export function AttributeForm({ path, weights, item, onClose }) {
  const [form, setForm] = useState(item || { name: "", type: "yesno", isWeight: false });
  return (
    <FormModal title={item ? "Edit attribute" : "New attribute"} onClose={onClose} onSubmit={() => (item ? put(`${path}/${item.id}`, form) : post(path, form))}>
      <Field label="Name"><Input required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
      <Field label="Control">
        <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, isWeight: false })}>
          <option value="yesno">Yes / No</option>
          <option value="number">Number</option>
        </Select>
      </Field>
      {weights && form.type === "number" && <Check label="This is a bag weight (LB)" checked={form.isWeight} onChange={(e) => setForm({ ...form, isWeight: e.target.checked })} />}
    </FormModal>
  );
}
export const describeAttribute = (a) => `${a.type === "yesno" ? "Yes / No" : "Number"}${a.isWeight ? " · Weight (LB)" : ""}`;
