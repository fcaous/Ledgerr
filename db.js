// Local-first store (IndexedDB, in-memory cache) + optional Supabase sync over plain REST.
const listeners = new Set(); let idb; const cache = new Map(); const meta = new Map(); let syncTimer; let syncing = false;
export const onChange = (f) => (listeners.add(f), () => listeners.delete(f));
const emit = () => listeners.forEach((f) => f());
const req = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = (s, mode = "readonly") => idb.transaction(s, mode).objectStore(s);
const nowIso = () => new Date().toISOString();

export async function init() {
  idb = await new Promise((ok, no) => { const o = indexedDB.open("ledger", 2); o.onupgradeneeded = () => { const d = o.result, has = (n) => d.objectStoreNames.contains(n); if (!has("rec")) d.createObjectStore("rec", { keyPath: "id" }); if (!has("meta")) d.createObjectStore("meta"); if (!has("blob")) d.createObjectStore("blob"); }; o.onsuccess = () => ok(o.result); o.onerror = () => no(o.error); });
  for (const r of await req(tx("rec").getAll())) cache.set(r.id, r);
  const keys = await req(tx("meta").getAllKeys()); const vals = await req(tx("meta").getAll());
  keys.forEach((k, i) => meta.set(k, vals[i]));
}
// File contents kept on this device (offline copy of Sources). Metadata lives in normal records.
export const blobPut = (id, blob) => req(tx("blob", "readwrite").put(blob, id));
export const blobGet = (id) => req(tx("blob").get(id));
export const blobDel = (id) => req(tx("blob", "readwrite").delete(id));
export const blobKeys = () => req(tx("blob").getAllKeys());
export const records = () => [...cache.values()];
export const get = (id) => cache.get(id)?.data;
export const getMeta = (k, d) => (meta.has(k) ? meta.get(k) : d);
export function setMeta(k, v) { meta.set(k, v); return req(tx("meta", "readwrite").put(v, k)); }
export function delMeta(k) { meta.delete(k); return req(tx("meta", "readwrite").delete(k)); }

export async function put(kind, data, id = crypto.randomUUID()) {
  const rec = { id, kind, data, updated_at: nowIso(), deleted: false, dirty: 1 };
  cache.set(id, rec); await req(tx("rec", "readwrite").put(rec)); emit(); queueSync(); return id;
}
export async function patch(id, fields) { const r = cache.get(id); if (r) await put(r.kind, { ...r.data, ...fields }, id); }
export async function remove(id) { const r = cache.get(id); if (!r) return; const rec = { ...r, deleted: true, data: {}, updated_at: nowIso(), dirty: 1 }; cache.set(id, rec); await req(tx("rec", "readwrite").put(rec)); emit(); queueSync(); }

export const SETTINGS_ID = "00000000-0000-4000-8000-000000000001";
export const DEFAULTS = { base: "USD", theme: "dark", staleDays: 30, balance: 0 };
export const settings = () => ({ ...DEFAULTS, ...(get(SETTINGS_ID) || {}) });
export const saveSettings = (f) => put("setting", { ...settings(), ...f }, SETTINGS_ID);

export async function exportAll() { return JSON.stringify({ app: "ledger", v: 1, at: nowIso(), records: records().filter((r) => !r.deleted).map(({ id, kind, data, updated_at }) => ({ id, kind, data, updated_at })) }); }
export async function importAll(text) {
  const j = JSON.parse(text); if (j.app !== "ledger" || !Array.isArray(j.records)) throw new Error("This is not a Ledger backup file.");
  let n = 0; for (const r of j.records) { if (!r.id || !r.kind || typeof r.data !== "object") continue; const cur = cache.get(r.id); if (cur && cur.updated_at >= r.updated_at) continue; const rec = { id: r.id, kind: r.kind, data: r.data, updated_at: r.updated_at || nowIso(), deleted: false, dirty: 1 }; cache.set(rec.id, rec); await req(tx("rec", "readwrite").put(rec)); n++; }
  emit(); queueSync(); return n;
}
export async function wipeLocal() { cache.clear(); await req(tx("rec", "readwrite").clear()); await req(tx("blob", "readwrite").clear()); for (const k of ["session", "cursor"]) await delMeta(k); emit(); }

// ---- Supabase (REST only, no SDK, so it works offline-first and needs no build step) ----
export const cfg = () => ({ url: (getMeta("sb_url", "") || "").replace(/\/+$/, ""), key: getMeta("sb_key", "") });
export const session = () => getMeta("session", null);
export const syncStatus = { state: "off", at: null, error: "" };
const setStatus = (state, error = "") => { syncStatus.state = state; syncStatus.error = error; if (state === "ok") syncStatus.at = new Date(); emit(); };

async function auth(path, body) {
  const { url, key } = cfg(); if (!url || !key) throw new Error("Add your Supabase URL and key first.");
  let r; try { r = await fetch(`${url}/auth/v1/${path}`, { method: "POST", headers: { apikey: key, "Content-Type": "application/json" }, body: JSON.stringify(body) }); } catch { throw new Error("Can't reach Supabase. Check the URL and your connection."); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.msg || j.error_description || j.message || `Sign-in failed (${r.status})`); return j;
}
const keep = (j) => setMeta("session", { access: j.access_token, refresh: j.refresh_token, exp: Date.now() / 1000 + (j.expires_in || 3600), uid: j.user.id, email: j.user.email });
export async function signIn(email, password) { await keep(await auth("token?grant_type=password", { email, password })); emit(); syncNow(); }
export async function signUp(email, password) { const j = await auth("signup", { email, password }); if (j.access_token) { await keep(j); emit(); syncNow(); return "ok"; } return "confirm"; }
export async function signOut() { await delMeta("session"); await delMeta("cursor"); setStatus("off"); }
async function token() {
  let s = session(); if (!s) return null;
  if (s.exp - 60 < Date.now() / 1000) { try { await keep(await auth("token?grant_type=refresh_token", { refresh_token: s.refresh })); } catch (e) { if (/invalid|expired|not found/i.test(e.message)) await delMeta("session"); throw e; } s = session(); }
  return s;
}
const H = (s, key, extra = {}) => ({ apikey: key, Authorization: `Bearer ${s.access}`, "Content-Type": "application/json", ...extra });

/** Supabase base URL, key and a fresh access token, or null when not signed in. Used by file storage. */
export async function sb() { const s = await token().catch(() => null); const { url, key } = cfg(); return s && url && key ? { url, key, s, uid: s.uid } : null; }
export const afterSync = (f) => { syncHooks.add(f); return () => syncHooks.delete(f); };
const syncHooks = new Set();
export function queueSync() { clearTimeout(syncTimer); if (session()) syncTimer = setTimeout(syncNow, 1500); }
export async function syncNow() {
  if (syncing || !session()) return; if (!navigator.onLine) return setStatus("offline");
  syncing = true; setStatus("syncing");
  try {
    const s = await token(); if (!s) return; const { url, key } = cfg();
    const dirty = [...cache.values()].filter((r) => r.dirty);
    for (let i = 0; i < dirty.length; i += 100) {
      const batch = dirty.slice(i, i + 100);
      const r = await fetch(`${url}/rest/v1/records?on_conflict=id`, { method: "POST", headers: H(s, key, { Prefer: "resolution=merge-duplicates,return=minimal" }), body: JSON.stringify(batch.map((x) => ({ id: x.id, user_id: s.uid, kind: x.kind, data: x.data, updated_at: x.updated_at, deleted: x.deleted }))) });
      if (!r.ok) throw new Error(`Upload failed (${r.status}). Did you run supabase.sql?`);
      for (const x of batch) { const cur = cache.get(x.id); if (cur && cur.updated_at === x.updated_at) { const c2 = { ...cur, dirty: 0 }; cache.set(x.id, c2); await req(tx("rec", "readwrite").put(c2)); } }
    }
    let cursor = getMeta("cursor", null); let got = 0;
    for (;;) {
      const q = `${url}/rest/v1/records?select=id,kind,data,updated_at,deleted,synced_at&order=synced_at.asc&limit=500${cursor ? `&synced_at=gt.${encodeURIComponent(cursor)}` : ""}`;
      const r = await fetch(q, { headers: H(s, key) }); if (!r.ok) throw new Error(`Download failed (${r.status})`);
      const rows = await r.json();
      for (const x of rows) {
        const cur = cache.get(x.id);
        if (!cur || cur.updated_at <= x.updated_at) { const rec = { id: x.id, kind: x.kind, data: x.data, updated_at: x.updated_at, deleted: x.deleted, dirty: 0 }; cache.set(rec.id, rec); await req(tx("rec", "readwrite").put(rec)); got++; }
        cursor = x.synced_at;
      }
      if (rows.length < 500) break;
    }
    if (cursor) await setMeta("cursor", cursor);
    setStatus("ok"); if (got) emit(); syncHooks.forEach((f) => { try { f(); } catch { /* hook failed */ } });
  } catch (e) { setStatus("error", e.message || String(e)); } finally { syncing = false; }
}
addEventListener("online", () => syncNow());
