// Device-local outbox. Authentication secrets are never written to IndexedDB.
const DB_NAME = "vnt-activity-outbox";
const STORE = "pending";
const REJECTED_STORE = "rejected";
const DB_VERSION = 3;
const openDb = () => new Promise((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, DB_VERSION);
  request.onupgradeneeded = () => {
    const db = request.result;
    if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    if (!db.objectStoreNames.contains(REJECTED_STORE)) db.createObjectStore(REJECTED_STORE, { keyPath: "id" });
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error || new Error("Lokalni red aktivnosti nije dostupan."));
});
const transact = async (mode, action, storeName = STORE) => {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const result = action(tx.objectStore(storeName));
      tx.oncomplete = () => resolve(result?.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("Lokalno čuvanje nije uspjelo."));
    });
  } finally { db.close(); }
};
const serialize = async (formData) => {
  const entries = [];
  for (const [key, value] of formData.entries()) {
    if (["participant_code","access_token","email_session_token","activity_email","activity_email_code"].includes(key)) continue;
    if (value instanceof Blob) entries.push([key, { blob: value, name: value.name || "", type: value.type || "application/octet-stream" }]);
    else entries.push([key, String(value)]);
  }
  return entries;
};
const restore = (entries, credentials = {}) => {
  const form = new FormData();
  for (const [key, value] of entries) {
    if (value && typeof value === "object" && value.blob instanceof Blob) form.append(key, value.blob, value.name || "dokaz");
    else form.append(key, value);
  }
  for (const key of ["participant_code","access_token","email_session_token"]) {
    if (credentials[key]) form.set(key, credentials[key]);
  }
  return form;
};
export async function savePendingActivity(formData) {
  const id = String(formData.get("submission_request_id") || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Nedostaje ispravan identifikator prijave.");
  const method = String(formData.get("submission_method") || "evidence");
  const record = {
    id, saved_at: new Date().toISOString(),
    requires_auth: !["quick","manual"].includes(method),
    entries: await serialize(formData)
  };
  await transact("readwrite", store => store.put(record));
  return id;
}
export async function getPendingActivityCount() {
  return transact("readonly", store => store.count());
}
export async function getRejectedActivityCount() {
  return transact("readonly", store => store.count(), REJECTED_STORE);
}
const archiveRejectedActivity = async (record, detail, status) => {
  const db = await openDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE, REJECTED_STORE], "readwrite");
      tx.objectStore(REJECTED_STORE).put({ ...record, rejected_at: new Date().toISOString(), rejection_reason: detail, http_status: status || null });
      tx.objectStore(STORE).delete(record.id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("Nije moguće izdvojiti odbijenu prijavu."));
    });
  } finally { db.close(); }
};
export async function syncPendingActivities(supabase, credentials = {}) {
  if (!navigator.onLine || !supabase) return {
    sent: 0, remaining: await getPendingActivityCount(), needsAuth: 0,
    failure: !navigator.onLine ? "Uređaj još nema aktivnu internet vezu." : "Veza sa servisom za prijave nije spremna."
  };
  const db = await openDb();
  let records;
  try {
    records = await new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
  let sent = 0, needsAuth = 0, rejected = 0, failure = "";
  for (const record of records.sort((a,b) => a.saved_at.localeCompare(b.saved_at))) {
    const method = String(record.entries?.find(entry => entry[0] === "submission_method")?.[1] || "evidence");
    const requiresAuth = record.requires_auth ?? !["quick", "manual"].includes(method);
    if (requiresAuth && !(credentials.email_session_token ||
        (credentials.participant_code && credentials.access_token))) { needsAuth++; continue; }
    try {
      const { data, error } = await supabase.functions.invoke("submit-activity", {
        body: restore(record.entries, credentials)
      });
      if (error) {
        let detail = error?.message || "Server nije prihvatio prijavu.";
        try {
          const response = error?.context;
          const payload = response?.clone ? await response.clone().json() : response?.json ? await response.json() : null;
          if (payload?.error) detail = payload.error;
        } catch {}
        const status = Number(error?.context?.status || error?.status || 0);
        failure = status ? detail + " (HTTP " + status + ")." : detail;
        if (status >= 400 && status < 500 && ![408, 425, 429].includes(status)) {
          await archiveRejectedActivity(record, failure, status);
          rejected++;
          failure = "";
          continue;
        }
        break;
      }
      if (!data?.success) {
        failure = data?.error || "Server nije potvrdio prijem prijave.";
        await archiveRejectedActivity(record, failure, 400);
        rejected++;
        failure = "";
        continue;
      }
      await transact("readwrite", store => store.delete(record.id));
      sent++;
    } catch { break; }
  }
  return { sent, remaining: await getPendingActivityCount(), needsAuth, rejected, rejectedTotal: await getRejectedActivityCount(), failure };
}
