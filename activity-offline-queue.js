// Device-local offline queue for activity submissions. Records stay on this device until the server confirms them.
const DB_NAME = "vnt-activity-outbox";
const STORE = "pending";
const DB_VERSION = 1;
const openDb = () => new Promise((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, DB_VERSION);
  request.onupgradeneeded = () => {
    const db = request.result;
    if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error || new Error("Lokalni red aktivnosti nije dostupan."));
});
const transact = async (mode, action) => {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      const result = action(store);
      tx.oncomplete = () => resolve(result?.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("Lokalno čuvanje nije uspjelo."));
    });
  } finally { db.close(); }
};
const serialize = async (formData) => {
  const entries = [];
  for (const [key, value] of formData.entries()) {
    if (value instanceof Blob) entries.push([key, { blob: value, name: value.name || "", type: value.type || "application/octet-stream" }]);
    else entries.push([key, String(value)]);
  }
  return entries;
};
const restore = (entries) => {
  const form = new FormData();
  for (const [key, value] of entries) {
    if (value && typeof value === "object" && value.blob instanceof Blob) {
      form.append(key, value.blob, value.name || "dokaz");
    } else form.append(key, value);
  }
  return form;
};
export async function savePendingActivity(formData) {
  const id = String(formData.get("submission_request_id") || "");
  if (!id) throw new Error("Nedostaje identifikator prijave; aktivnost nije sačuvana lokalno.");
  const record = {
    id, saved_at: new Date().toISOString(),
    entries: await serialize(formData)
  };
  await transact("readwrite", store => store.put(record));
  return id;
}
export async function getPendingActivityCount() {
  return transact("readonly", store => store.count());
}
export async function syncPendingActivities(supabase) {
  if (!navigator.onLine || !supabase) return { sent: 0, remaining: await getPendingActivityCount() };
  const db = await openDb();
  let records;
  try {
    records = await new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
  let sent = 0;
  for (const record of records.sort((a,b) => a.saved_at.localeCompare(b.saved_at))) {
    try {
      const { data, error } = await supabase.functions.invoke("submit-activity", { body: restore(record.entries) });
      if (error) {
        const status = Number(error?.context?.status || error?.status || 0);
        if (status && status < 500 && status !== 409) continue;
        break;
      }
      if (!data?.success) break;
      await transact("readwrite", store => store.delete(record.id));
      sent++;
    } catch { break; }
  }
  return { sent, remaining: await getPendingActivityCount() };
}
