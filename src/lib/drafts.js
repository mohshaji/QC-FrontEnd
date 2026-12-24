// Inspection drafts kept on this device (IndexedDB).
let opening;
function open() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("eqms", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("drafts", { keyPath: "key" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    opening = undefined;
    throw error;
  });
  return opening;
}

async function run(mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("drafts", mode);
    const request = action(tx.objectStore("drafts"));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

const pointer = (userId) => `eqms.current.${userId}`;

export const draftKey = (userId, lineId, slotStart, productId) => `${userId}|${lineId}|${slotStart}|${productId}`;
export const listDrafts = async (userId) =>
  (await run("readonly", (s) => s.getAll())).filter((d) => d.userId === userId);
export const saveDraft = (draft) => run("readwrite", (s) => s.put(draft));

export async function setCurrentDraft(draft) {
  await saveDraft(draft);
  localStorage.setItem(pointer(draft.userId), draft.key);
}

export async function currentDraft(userId) {
  const key = localStorage.getItem(pointer(userId));
  return key ? (await run("readonly", (s) => s.get(key))) || null : null;
}

export async function deleteDraft(draft) {
  if (localStorage.getItem(pointer(draft.userId)) === draft.key) localStorage.removeItem(pointer(draft.userId));
  await run("readwrite", (s) => s.delete(draft.key));
}

/** Removes drafts whose window has ended, keeping the open one so a lost response can still be recovered. */
export async function purgeExpired(userId) {
  const current = localStorage.getItem(pointer(userId));
  const now = new Date().toISOString();
  for (const draft of await listDrafts(userId)) {
    if (draft.slotEnd <= now && draft.key !== current) await deleteDraft(draft);
  }
}

export async function clearDrafts(userId) {
  for (const draft of await listDrafts(userId)) await deleteDraft(draft);
  localStorage.removeItem(pointer(userId));
}

export function newDraft(userId, line, product, started) {
  const { definition, definitionHash, slot, token } = started;
  return {
    key: draftKey(userId, line.id, slot.start, product.id),
    userId,
    lineId: line.id,
    productId: product.id,
    slotStart: slot.start,
    slotEnd: slot.end,
    slot,
    token,
    definition,
    definitionHash,
    inspectionId: null,
    step: 1,
    inspection: {},
    bags: Array.from({ length: definition.master.bagCount }, () => ({ number: "", values: {} })),
    faults: {},
    comments: "",
    attempted: null,
  };
}
