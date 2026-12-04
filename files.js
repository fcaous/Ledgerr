// Sources storage: file details are normal records (kind "source", so they sync like everything else).
// File contents are kept on this device (IndexedDB) and, when signed in, in a private Supabase Storage bucket.
import * as S from "./db.js";
import { makeZip, readZip } from "./zip.js";

export const BUCKET = "sources", MAX_BYTES = 50 * 1024 * 1024, TRASH_DAYS = 30;
const listeners = new Set(); export const onProgress = (f) => (listeners.add(f), () => listeners.delete(f));
export const state = { uploading: new Set(), errors: new Map() };
const ping = () => listeners.forEach((f) => f());

export const all = () => S.records().filter((r) => r.kind === "source" && !r.deleted).map((r) => ({ id: r.id, ...r.data }));
export const live = () => all().filter((s) => !s.trashedAt);
export const trashed = () => all().filter((s) => s.trashedAt);
export const get = (id) => { const d = S.get(id); return d ? { id, ...d } : null; };
export const usage = () => live().concat(trashed()).reduce((a, s) => a + (s.size || 0), 0);
export const extOf = (n) => { const i = n.lastIndexOf("."); return i > 0 ? n.slice(i + 1).toLowerCase() : ""; };
export const kindOf = (s) => {
  const t = s.type || "", x = extOf(s.name || s.orig || "");
  if (t.startsWith("image/")) return "image"; if (t === "application/pdf" || x === "pdf") return "pdf"; if (t.startsWith("video/")) return "video"; if (t.startsWith("audio/")) return "audio";
  if (["zip", "rar", "7z", "tar", "gz", "tgz"].includes(x) || /zip|compressed|x-tar|x-7z/.test(t)) return "zip";
  if (["csv", "tsv"].includes(x)) return "csv"; if (t.startsWith("text/") || ["txt", "md", "json", "log", "xml", "yml", "yaml", "js", "ts", "py", "html", "css", "ini", "env", "sql", "sh"].includes(x)) return "text";
  if (["xls", "xlsx", "ods"].includes(x)) return "sheet"; if (["doc", "docx", "odt", "rtf"].includes(x)) return "doc"; return "file";
};
/** Name to save as: keeps the original extension if the new name lost it. */
export function dlName(s) { const n = (s.name || s.orig || "file").trim(); const ox = extOf(s.orig || ""); return ox && !extOf(n) ? `${n}.${ox}` : n; }
export const fmtSize = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB` : n < 1073741824 ? `${(n / 1048576).toFixed(n < 10485760 ? 1 : 0)} MB` : `${(n / 1073741824).toFixed(2)} GB`);

export async function sha256(blob) { try { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()))].map((b) => b.toString(16).padStart(2, "0")).join(""); } catch { return ""; } }

/** Adds files. Returns {added, skipped:[{name, why}], dups:[{name, of}]} . Duplicates are added only when allowDup is true. */
export async function add(fileList, { folder = "", link = null, tags = [], allowDup = false } = {}) {
  const out = { added: [], skipped: [], dups: [] }; const cur = all();
  for (const f of [...fileList]) {
    if (!f.size && !f.name) continue;
    const hash = await sha256(f); const same = hash && cur.find((s) => s.hash === hash && !s.trashedAt);
    if (same && !allowDup) { out.dups.push({ file: f, name: f.name, of: same.name }); continue; }
    const id = crypto.randomUUID(); await S.blobPut(id, f);
    await S.put("source", { name: f.name || "Untitled", orig: f.name || "", size: f.size, type: f.type || "", folder, tags, note: "", from: "", pinned: false, hash, expires: "", link, trashedAt: null, at: new Date().toISOString(), up: false }, id);
    out.added.push(id); if (f.size > MAX_BYTES) out.skipped.push({ name: f.name, why: `Over 50 MB. It stays on this device and won't upload unless your Supabase limit is raised.` });
  }
  uploadPending(); return out;
}

async function call(path, init = {}) {
  const c = await S.sb(); if (!c) throw new Error("Sign in under Settings to use cloud storage.");
  let r; try { r = await fetch(`${c.url}/storage/v1/${path}`, { ...init, headers: { apikey: c.key, Authorization: `Bearer ${c.s.access}`, ...(init.headers || {}) } }); } catch { throw new Error("Can't reach Supabase. Check your connection."); }
  if (!r.ok) { const j = await r.json().catch(() => ({})); const m = j.message || j.error || `Error ${r.status}`; throw new Error(/bucket not found/i.test(m) ? "The storage bucket is missing. Run the updated supabase.sql once." : /exceeded|too large|maximum/i.test(m) ? "File is larger than your Supabase upload limit." : /row-level|policy|not authorized|unauthorized/i.test(m) ? "Storage isn't set up for your account. Run the updated supabase.sql once." : m); }
  return { r, c };
}
const pathOf = (id) => `${S.session()?.uid}/${id}`;

let busy = false;
export async function uploadPending() {
  if (busy || !S.session() || !navigator.onLine) return; busy = true;
  try {
    for (const s of live().concat(trashed())) {
      if (s.up || s.size > MAX_BYTES) continue; const blob = await S.blobGet(s.id); if (!blob) continue;
      state.uploading.add(s.id); state.errors.delete(s.id); ping();
      try { await call(`object/${BUCKET}/${pathOf(s.id)}`, { method: "POST", headers: { "x-upsert": "true", "Content-Type": blob.type || "application/octet-stream" }, body: blob }); await S.patch(s.id, { up: true }); }
      catch (e) { state.errors.set(s.id, e.message); if (/bucket|set up|Sign in/.test(e.message)) { state.uploading.delete(s.id); break; } }
      state.uploading.delete(s.id); ping();
    }
  } finally { busy = false; ping(); }
}
S.afterSync(uploadPending); addEventListener("online", uploadPending);

/** The file's bytes: the copy on this device, or downloaded (and kept) from Supabase. */
export async function blobOf(id) {
  const have = await S.blobGet(id); if (have) return have; const s = get(id);
  if (!s?.up) throw new Error("This file isn't on this device and was never uploaded.");
  const { r } = await call(`object/authenticated/${BUCKET}/${pathOf(id)}`); const b = await r.blob(); const blob = new Blob([b], { type: s.type || b.type }); await S.blobPut(id, blob); return blob;
}
export const onDevice = async (id) => !!(await S.blobGet(id));

export async function share(id, seconds) {
  const s = get(id); if (!s) throw new Error("File not found."); if (!S.session()) throw new Error("Sign in under Settings first. Links are served from your Supabase storage.");
  if (!s.up) { await uploadPending(); if (!get(id)?.up) throw new Error(state.errors.get(id) || "The file hasn't finished uploading yet. Try again in a moment."); }
  const { r, c } = await call(`object/sign/${BUCKET}/${pathOf(id)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: seconds }) });
  const j = await r.json(); const u = j.signedURL || j.signedUrl; if (!u) throw new Error("Supabase didn't return a link."); return `${c.url}/storage/v1${u.startsWith("/") ? u : "/" + u}${u.includes("?") ? "&" : "?"}download=${encodeURIComponent(dlName(s))}`;
}

export const trash = (id) => S.patch(id, { trashedAt: new Date().toISOString() });
export const restore = (id) => S.patch(id, { trashedAt: null });
export async function destroy(id) {
  const s = get(id); await S.blobDel(id).catch(() => {}); await S.remove(id);
  if (s?.up && S.session()) call(`object/${BUCKET}/${pathOf(id)}`, { method: "DELETE" }).catch(() => {});
}
/** Permanently deletes anything that has been in the trash for 30 days. */
export async function purge() { const cut = Date.now() - TRASH_DAYS * 864e5; for (const s of trashed()) if (+new Date(s.trashedAt) < cut) await destroy(s.id); }
export const daysLeft = (s) => Math.max(0, TRASH_DAYS - Math.floor((Date.now() - +new Date(s.trashedAt)) / 864e5));

export function expiring(days = 14, today = new Date().toISOString().slice(0, 10)) {
  const end = new Date(+new Date(today) + days * 864e5).toISOString().slice(0, 10);
  return live().filter((s) => s.expires && s.expires <= end).sort((a, b) => a.expires.localeCompare(b.expires));
}

export function save(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); }
export async function zipOf(ids, onStep) {
  const files = []; let i = 0; for (const id of ids) { const s = get(id); if (!s) continue; onStep?.(++i, ids.length); files.push({ name: dlName(s), data: new Uint8Array(await (await blobOf(id)).arrayBuffer()) }); }
  return makeZip(files);
}
/** Everything: the data backup plus every file, in one zip. manifest.json says which file belongs to which record. */
export async function backupZip(json, onStep) {
  const files = [{ name: "ledger-backup.json", data: new TextEncoder().encode(json) }], manifest = {}, used = new Set(); const list = all(); let i = 0;
  for (const s of list) {
    onStep?.(++i, list.length); let p = `files/${s.folder ? s.folder + "/" : ""}${dlName(s)}`, n = 2; while (used.has(p.toLowerCase())) p = `files/${s.folder ? s.folder + "/" : ""}${n++}-${dlName(s)}`; used.add(p.toLowerCase());
    try { files.push({ name: p, data: new Uint8Array(await (await blobOf(s.id)).arrayBuffer()) }); manifest[p] = s.id; } catch { /* not on this device and never uploaded */ }
  }
  files.push({ name: "manifest.json", data: new TextEncoder().encode(JSON.stringify(manifest)) }); return makeZip(files);
}
/** Restores a zip made by backupZip. Returns {records, files}. */
export async function restoreZip(blob, importAll) {
  const z = await readZip(blob), by = new Map(z.map((f) => [f.name, f])); const j = by.get("ledger-backup.json"); if (!j) throw new Error("This zip has no ledger-backup.json. Was it made by Ledger?");
  const records = await importAll(new TextDecoder().decode(j.data)); let files = 0; const man = by.get("manifest.json") ? JSON.parse(new TextDecoder().decode(by.get("manifest.json").data)) : {};
  for (const [path, id] of Object.entries(man)) { const f = by.get(path), s = get(id); if (f && s) { await S.blobPut(id, new Blob([f.data], { type: s.type || "application/octet-stream" })); files++; } }
  uploadPending(); return { records, files };
}
