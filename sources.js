// Sources tab: files you keep next to your numbers. All DOM for the tab lives here.
import * as S from "./db.js";
import * as F from "./files.js";
import { listZip } from "./zip.js";

let X = null; // helpers handed over by app.js
const V = { folder: "all", tag: "", sort: "new", view: "list", sel: null, link: "" };
let thumbUrls = [], prevUrl = null;
const SORTS = [["new", "Newest"], ["old", "Oldest"], ["name", "Name"], ["big", "Largest"], ["kind", "Type"]];
const EXP = [["Never", 0], ["1 hour", 3600], ["1 day", 86400], ["7 days", 604800], ["30 days", 2592000]];

export function init(ctx) {
  X = ctx;
  F.onProgress(() => { if (isHere() && !document.querySelector("[data-sheet]")) X.render(); });
  F.purge().catch(() => {}); wire();
}
const isHere = () => location.hash.startsWith("#/sources");
const e = (s) => X.e(s);

// ---------- what a file can be attached to ----------
function linkables() {
  const L = [], d = (x) => X.dlabel(x);
  for (const s of X.rows("sale")) L.push({ id: s.id, kind: "sale", label: `Sale: ${s.qty} × ${s.item} (${d(s.date)})` });
  for (const p of X.rows("purchase")) L.push({ id: p.id, kind: "purchase", label: `Purchase: ${p.qty} × ${p.item} (${d(p.date)})` });
  for (const p of X.rows("paycheck")) L.push({ id: p.id, kind: "paycheck", label: `Paycheck: ${p.name} (${d(p.date)})` });
  for (const b of X.rows("bill")) L.push({ id: b.id, kind: "bill", label: `Bill: ${b.name}` });
  for (const x of X.rows("expense")) L.push({ id: x.id, kind: "expense", label: `Spending: ${x.title} (${d(x.date)})` });
  for (const g of X.rows("goal")) L.push({ id: g.id, kind: "goal", label: `Goal: ${g.title}` });
  return L;
}
const linkOf = (s) => (s.link ? linkables().find((l) => l.id === s.link.id) || { label: "Deleted record", gone: true } : null);
export const countFor = (id) => F.live().filter((s) => s.link?.id === id).length;
export const filesButton = (id) => (id ? `<button type="button" class="btn-g btn-s" data-src="linked" data-id="${id}">${X.ic("clip")}Files${countFor(id) ? ` (${countFor(id)})` : ""}</button>` : "");

const folderList = () => [...new Set([...(S.settings().folders || []), ...F.all().map((s) => s.folder).filter(Boolean)])].sort((a, b) => a.localeCompare(b));
const tagList = () => { const m = new Map(); for (const s of F.live()) for (const t of s.tags || []) m.set(t, (m.get(t) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); };

function visible() {
  const trash = V.folder === "trash"; let l = trash ? F.trashed() : F.live();
  if (V.folder === "pinned") l = l.filter((s) => s.pinned); else if (V.folder === "unfiled") l = l.filter((s) => !s.folder); else if (V.folder.startsWith("f:")) l = l.filter((s) => s.folder === V.folder.slice(2));
  if (V.tag) l = l.filter((s) => (s.tags || []).includes(V.tag)); if (V.link) l = l.filter((s) => s.link?.id === V.link);
  const by = { new: (a, b) => b.at.localeCompare(a.at), old: (a, b) => a.at.localeCompare(b.at), name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }), big: (a, b) => b.size - a.size, kind: (a, b) => F.kindOf(a).localeCompare(F.kindOf(b)) || a.name.localeCompare(b.name) }[V.sort];
  return l.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || by(a, b));
}
const when = (s) => new Date(s.at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: new Date(s.at).getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
const badge = (s) => {
  if (s.trashedAt) return `<span class="pill">${F.daysLeft(s)} days left</span>`;
  const out = []; if (s.expires) { const late = s.expires < X.today(); out.push(`<span class="pill ${late || X.addDays(X.today(), 7) >= s.expires ? "warn" : ""}">${late ? "Expired" : "Expires"} ${e(X.dlabel(s.expires))}</span>`); }
  if (!S.session()) out.push(`<span class="pill">This device only</span>`); else if (F.state.errors.has(s.id)) out.push(`<span class="pill warn" title="${e(F.state.errors.get(s.id))}">Upload failed</span>`); else if (F.state.uploading.has(s.id)) out.push(`<span class="pill pulse">Uploading</span>`); else if (!s.up && s.size > F.MAX_BYTES) out.push(`<span class="pill warn">Too big to upload</span>`); else if (!s.up) out.push(`<span class="pill">Waiting to upload</span>`);
  return out.join("");
};
const icon = (s) => { const k = F.kindOf(s), x = F.extOf(s.name || s.orig || "").slice(0, 4).toUpperCase(); return k === "image" && s.size < 6e6 ? `<span class="fi" data-k="image" data-thumb="${s.id}">${x || "IMG"}</span>` : `<span class="fi" data-k="${k}">${e(x || k.toUpperCase().slice(0, 3))}</span>`; };

function fileRow(s) {
  const L = linkOf(s), on = V.sel?.has(s.id), tags = (s.tags || []).map((t) => `<span class="tag">${e(t)}</span>`).join("");
  return `<div class="sfile${on ? " on" : ""}" data-src="open" data-id="${s.id}" data-q="${e([s.name, s.note, s.folder, (s.tags || []).join(" "), s.from].join(" ").toLowerCase())}" role="button" tabindex="0">
    ${V.sel ? `<span class="circ" ${on ? "data-on" : ""}>${on ? X.ic("check") : ""}</span>` : ""}${icon(s)}
    <div class="fill"><p class="t1 trunc">${s.pinned ? `<span class="pin" aria-label="Pinned">${X.ic("pin")}</span>` : ""}${e(s.name)}</p>
    <p class="t2 trunc">${F.fmtSize(s.size)} · ${when(s)}${s.folder ? ` · ${e(s.folder)}` : ""}${L ? ` · ${e(L.label)}` : ""}</p>${tags || badge(s) ? `<p class="smeta">${tags}${badge(s)}</p>` : ""}</div></div>`;
}

// ---------- page ----------
export function page() {
  if (V.sel && V.folder !== "trash" && false) V.sel = null;
  const list = visible(), live = F.live(), tr = F.trashed(), used = F.usage(), quota = 1024 * 1048576, folders = folderList(), tags = tagList(), signed = !!S.session();
  const chip = (k, label, n) => `<button class="chip" aria-pressed="${V.folder === k}" data-src="folder" data-v="${e(k)}">${label}${n != null ? `<b>${n}</b>` : ""}</button>`;
  const linked = V.link ? linkables().find((l) => l.id === V.link) : null;
  const body = `
  <div class="srcbar"><label class="btn"><input type="file" multiple hidden data-srcfile>${X.ic("upload")}Add files</label>
    <button class="btn-g" data-src="folders">${X.ic("folder")}Folders</button>
    ${live.length ? `<button class="btn-g" data-src="select">${V.sel ? "Done" : "Select"}</button>` : ""}</div>
  <div class="usage"><div class="bar-t"><i style="width:${Math.min(100, (used / quota) * 100).toFixed(1)}%"></i></div><p class="t2">${F.fmtSize(used)} used${signed ? " of 1 GB on the free plan" : ". Stored on this device. Sign in under Settings to back up and share."}</p></div>
  ${linked ? `<p class="msg">Showing files attached to <b>${e(linked.label)}</b>. New files you add here are attached to it. <button class="btn-text" data-src="unlink">Show all</button></p>` : ""}
  <div class="chips">${chip("all", "All", live.length)}${live.some((s) => s.pinned) ? chip("pinned", "Pinned", live.filter((s) => s.pinned).length) : ""}${folders.map((f) => chip("f:" + f, e(f), live.filter((s) => s.folder === f).length)).join("")}${folders.length && live.some((s) => !s.folder) ? chip("unfiled", "No folder", live.filter((s) => !s.folder).length) : ""}${tr.length ? chip("trash", "Trash", tr.length) : ""}</div>
  ${tags.length && V.folder !== "trash" ? `<div class="chips tags">${tags.slice(0, 24).map(([t, n]) => `<button class="chip sm" aria-pressed="${V.tag === t}" data-src="tag" data-v="${e(t)}">#${e(t)}<b>${n}</b></button>`).join("")}</div>` : ""}
  <div class="tools"><input class="input" type="search" placeholder="Search names, tags and notes" data-search aria-label="Search files">
    <select class="input" data-src="sort" aria-label="Sort by">${SORTS.map(([k, l]) => `<option value="${k}" ${V.sort === k ? "selected" : ""}>${l}</option>`).join("")}</select>
    <button class="btn-g btn-s" data-src="view" aria-label="${V.view === "list" ? "Show as grid" : "Show as list"}">${X.ic(V.view === "list" ? "grid" : "list")}</button></div>
  ${V.folder === "trash" && tr.length ? `<p class="msg">Files stay here for ${F.TRASH_DAYS} days, then they are deleted for good. <button class="btn-text bad" data-src="empty">Empty trash</button></p>` : ""}
  <div class="sfiles" data-view="${V.view}">${list.length ? list.map(fileRow).join("") : empty(live.length)}</div>
  ${V.sel ? selBar(list) : ""}`;
  return { title: "Sources", sub: live.length ? `${live.length} file${live.length === 1 ? "" : "s"}` : "Receipts, contracts, exports, anything", body };
}
function empty(has) { return `<div class="empty"><b>${has ? "Nothing here" : "No files yet"}</b>${has ? "Try another folder, tag or search." : "Tap Add files, or drop files on this page. Any type works, including zips."}</div>`; }
function selBar(list) {
  const n = V.sel.size, tr = V.folder === "trash";
  return `<div class="selbar"><span class="mono">${n} selected</span><button class="btn-g btn-s" data-src="selall">${n === list.length ? "None" : "All"}</button>${tr ? `<button class="btn btn-s" data-src="bres" ${n ? "" : "disabled"}>Restore</button><button class="btn-g btn-s btn-d" data-src="bdel" ${n ? "" : "disabled"}>Delete forever</button>` : `<button class="btn btn-s" data-src="bzip" ${n ? "" : "disabled"}>${X.ic("download")}Zip</button><button class="btn-g btn-s" data-src="btag" ${n ? "" : "disabled"}>Tag</button><button class="btn-g btn-s" data-src="bmove" ${n ? "" : "disabled"}>Move</button><button class="btn-g btn-s btn-d" data-src="btrash" ${n ? "" : "disabled"}>Trash</button>`}</div>`;
}
export async function after() {
  thumbUrls.forEach((u) => URL.revokeObjectURL(u)); thumbUrls = [];
  for (const el of document.querySelectorAll("[data-thumb]")) { try { const b = await S.blobGet(el.dataset.thumb); if (!b || !el.isConnected) continue; const u = URL.createObjectURL(b); thumbUrls.push(u); el.style.backgroundImage = `url("${u}")`; el.textContent = ""; el.classList.add("has"); } catch { /* no thumbnail */ } }
}
export function homeSection() {
  const l = F.expiring(14); if (!l.length) return "";
  return `<section class="sec"><div class="sec-h"><h2>Files expiring</h2><button class="btn-text mute" data-go="sources">All</button></div>${l.slice(0, 4).map((s) => `<div class="row tap" data-go="sources" data-src="open" data-id="${s.id}"><div class="fill"><p class="t1 trunc">${e(s.name)}</p><p class="t2">${s.expires < X.today() ? "Expired " : "Expires "}${e(X.dlabel(s.expires))}</p></div></div>`).join("")}</section>`;
}
export const expiringCount = () => F.expiring(0).length;

// ---------- adding ----------
export async function addFiles(files) {
  if (!files?.length) return; const folder = V.folder.startsWith("f:") ? V.folder.slice(2) : ""; const lk = V.link ? linkables().find((l) => l.id === V.link) : null; const opt = { folder, link: lk ? { id: lk.id, kind: lk.kind } : null };
  let r = await F.add(files, opt);
  if (r.dups.length && confirm(`${r.dups.length === 1 ? `"${r.dups[0].name}" is` : `${r.dups.length} files are`} identical to ${r.dups.length === 1 ? `"${r.dups[0].of}"` : "files you already have"}. Add anyway?`)) { const r2 = await F.add(r.dups.map((d) => d.file), { ...opt, allowDup: true }); r.added.push(...r2.added); }
  if (r.skipped.length) X.toast(r.skipped[0].why, "err"); else if (r.added.length) X.toast(r.added.length === 1 ? "File added" : `${r.added.length} files added`, "ok"); else if (r.dups.length) X.toast("Skipped duplicates", null);
  X.render();
}

// ---------- the file sheet ----------
const tagsOf = (str) => [...new Set(String(str || "").split(/[,\n]/).map((t) => t.trim().replace(/^#/, "").toLowerCase()).filter(Boolean))].slice(0, 12);
function openFile(id) {
  const s = F.get(id); if (!s) return;
  if (s.trashedAt) return X.sheet({ title: s.name, submit: "Restore", body: `<div data-prev class="prev"></div><p class="t2">${F.fmtSize(s.size)} · in the trash, ${F.daysLeft(s)} days left</p>`, onSubmit: async () => { await F.restore(id); X.toast("Restored", "ok"); }, onDelete: async () => { await F.destroy(id); X.toast("Deleted", null); }, delLabel: "Delete forever" }), void preview(id, document.querySelector("[data-prev]"));
  const folders = folderList(), L = linkables(), cur = new Set(s.tags || []), sug = tagList().map(([t]) => t).filter((t) => !cur.has(t)).slice(0, 8);
  const sh = X.sheet({ title: "File", body: `
    <div data-prev class="prev"></div>
    <div class="acts"><button type="button" class="btn btn-s" data-sa="dl">${X.ic("download")}Download</button><button type="button" class="btn-g btn-s" data-sa="share">${X.ic("share")}Share link</button><button type="button" class="btn-g btn-s" data-sa="pin">${X.ic("pin")}${s.pinned ? "Unpin" : "Pin"}</button><button type="button" class="btn-g btn-s" data-sa="rep">${X.ic("refresh")}Replace</button></div>
    ${X.fld("Name", "name", s.name, "required autocomplete=off")}
    <div class="two"><label class="fld"><span>Folder</span><select class="input" name="folder"><option value="">No folder</option>${folders.map((f) => `<option ${f === s.folder ? "selected" : ""} value="${e(f)}">${e(f)}</option>`).join("")}</select></label>${X.fld("Or new folder", "newf", "", 'placeholder="Name"')}</div>
    <label class="fld"><span>Tags, separated by commas</span><input class="input" name="tags" value="${e((s.tags || []).join(", "))}" autocomplete="off" autocapitalize="off"></label>
    ${sug.length ? `<div class="chips sm">${sug.map((t) => `<button type="button" class="chip sm" data-sa="addtag" data-v="${e(t)}">#${e(t)}</button>`).join("")}</div>` : ""}
    <label class="fld"><span>Attached to</span><select class="input" name="link"><option value="">Nothing</option>${L.map((l) => `<option value="${l.id}" ${s.link?.id === l.id ? "selected" : ""}>${e(l.label)}</option>`).join("")}</select></label>
    ${X.fld("Where it came from", "from", s.from, 'placeholder="Link or name of the source" autocapitalize=off')}${X.fld("Note", "note", s.note)}
    ${X.fld("Remind me about it on", "expires", s.expires, 'type="date"')}<p class="t2">${F.fmtSize(s.size)} · ${e(s.type || "unknown type")} · added ${when(s)}</p><input type="file" hidden data-repfile>`,
    submit: "Save",
    onSubmit: async (fd) => { const name = fd.get("name").trim(); if (!name) return "Enter a name."; const nf = fd.get("newf").trim(); const folder = nf || fd.get("folder"); const lk = L.find((l) => l.id === fd.get("link"));
      if (nf && !(S.settings().folders || []).includes(nf)) await S.saveSettings({ folders: [...(S.settings().folders || []), nf] });
      await S.patch(id, { name, folder, tags: tagsOf(fd.get("tags")), link: lk ? { id: lk.id, kind: lk.kind } : null, from: fd.get("from").trim(), note: fd.get("note").trim(), expires: fd.get("expires") || "" }); X.toast("Saved", "ok"); },
    onDelete: () => F.trash(id).then(() => X.toast("Moved to trash", null)), delLabel: "Move to trash" });
  const q = (k) => sh.querySelector(`[data-sa=${k}]`), name = () => sh.querySelector("[name=name]").value.trim() || s.name;
  q("dl").onclick = () => download(id, name()); q("share").onclick = () => shareSheet(id);
  q("pin").onclick = async () => { await F.get(id) && S.patch(id, { pinned: !s.pinned }); X.closeSheet(); };
  q("rep").onclick = () => sh.querySelector("[data-repfile]").click();
  sh.querySelector("[data-repfile]").onchange = async (ev) => { const f = ev.target.files[0]; if (!f) return; await S.blobPut(id, f); await S.patch(id, { size: f.size, type: f.type || s.type, hash: await F.sha256(f), up: false, orig: s.orig || f.name }); F.uploadPending(); X.toast("File replaced", "ok"); X.closeSheet(); };
  sh.addEventListener("click", (ev) => { const t = ev.target.closest("[data-sa=addtag]"); if (!t) return; const i = sh.querySelector("[name=tags]"); i.value = tagsOf(i.value + "," + t.dataset.v).join(", "); t.remove(); });
  preview(id, sh.querySelector("[data-prev]")); document.activeElement?.blur?.();
}
export async function download(id, name) { try { const s = F.get(id); F.save(await F.blobOf(id), F.dlName({ ...s, name: name || s.name })); } catch (x) { X.toast(x.message, "err"); } }

async function preview(id, el) {
  if (!el) return; const s = F.get(id), k = F.kindOf(s); const note = (m) => { if (el.isConnected) el.innerHTML = `<div class="prev-n"><span class="fi" data-k="${k}">${e(F.extOf(s.name).slice(0, 4).toUpperCase() || "FILE")}</span><p class="t2">${m}</p></div>`; };
  el.innerHTML = `<div class="prev-n"><p class="t2 pulse">Loading preview</p></div>`; if (prevUrl) { URL.revokeObjectURL(prevUrl); prevUrl = null; }
  let b; try { b = await F.blobOf(id); } catch (x) { return note(e(x.message)); } if (!el.isConnected) return;
  const url = () => (prevUrl = URL.createObjectURL(b));
  if (k === "image") el.innerHTML = `<img src="${url()}" alt="${e(s.name)}">`;
  else if (k === "pdf") el.innerHTML = `<iframe src="${url()}" title="${e(s.name)}"></iframe><p class="t2"><a href="${prevUrl}" target="_blank" rel="noopener">Open in a new tab</a></p>`;
  else if (k === "video") el.innerHTML = `<video src="${url()}" controls playsinline></video>`; else if (k === "audio") el.innerHTML = `<audio src="${url()}" controls></audio>`;
  else if (k === "zip") { const z = await listZip(b); if (!z) return note("No preview for this archive type."); el.innerHTML = `<div class="zl"><p class="t2">${z.total} item${z.total === 1 ? "" : "s"} inside</p>${z.map((f) => `<p class="row-z"><span class="trunc">${e(f.name)}</span><span class="mono mute">${F.fmtSize(f.size)}</span></p>`).join("")}</div>`; }
  else if (k === "text" || k === "csv") { if (b.size > 5e6) return note("Too large to preview. Download it instead."); const t = (await b.slice(0, 60000).text()); el.innerHTML = k === "csv" ? csvTable(t, F.extOf(s.name) === "tsv" ? "\t" : ",") : `<pre>${e(t)}${b.size > 60000 ? "\n…" : ""}</pre>`; }
  else note("No preview for this type. Use Download.");
}
function csvTable(t, d) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < t.length && rows.length < 40; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === d) { row.push(cell); cell = ""; } else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; } else cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); } if (!rows.length) return `<p class="t2">Empty file</p>`;
  return `<div class="csv"><table>${rows.map((r, i) => `<tr>${r.slice(0, 12).map((c) => `<${i ? "td" : "th"}>${e(c)}</${i ? "td" : "th"}>`).join("")}</tr>`).join("")}</table></div>`;
}

// ---------- share links ----------
function shareSheet(id) {
  const s = F.get(id); const sh = X.sheet({ title: "Share link", body: `<p class="mute">Creates a link anyone can use to download <b>${e(s.name)}</b>. It stops working when it expires or if you delete the file.</p>
    <label class="fld"><span>Link works for</span><select class="input" name="ex">${EXP.filter((x) => x[1]).map(([l, v]) => `<option value="${v}" ${v === 86400 ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    <div><button type="button" class="btn" data-sa="mk">Create link</button></div><div data-out></div>` });
  sh.querySelector("[data-sa=mk]").onclick = async (ev) => {
    const b = ev.currentTarget, out = sh.querySelector("[data-out]"); b.disabled = true; b.textContent = "Creating…";
    try { const u = await F.share(id, +sh.querySelector("[name=ex]").value); out.innerHTML = `<label class="fld"><span>Your link</span><input class="input mono" readonly value="${e(u)}" data-sel></label><div class="acts" style="margin-top:.5rem"><button type="button" class="btn btn-s" data-sa="copy">Copy</button>${navigator.share ? `<button type="button" class="btn-g btn-s" data-sa="send">Share…</button>` : ""}</div>`; X.sfx("ok");
      out.querySelector("[data-sel]").onfocus = (x) => x.target.select(); out.querySelector("[data-sa=copy]").onclick = async () => { try { await navigator.clipboard.writeText(u); X.toast("Link copied", "ok"); } catch { out.querySelector("[data-sel]").select(); X.toast("Press and hold to copy", null); } };
      out.querySelector("[data-sa=send]")?.addEventListener("click", () => navigator.share({ title: s.name, url: u }).catch(() => {})); b.textContent = "Create a new link"; }
    catch (x) { out.innerHTML = `<p class="msg bad">${e(x.message)}</p>`; b.textContent = "Create link"; X.sfx("err"); } b.disabled = false;
  };
}

// ---------- folders and bulk actions ----------
function foldersSheet() {
  const draw = () => { const f = folderList(), n = (x) => F.live().filter((s) => s.folder === x).length; return `${f.length ? f.map((x) => `<div class="row"><div class="fill"><p class="t1 trunc">${e(x)}</p><p class="t2">${n(x)} file${n(x) === 1 ? "" : "s"}</p></div><button type="button" class="btn-g btn-s" data-sa="ren" data-v="${e(x)}">Rename</button><button type="button" class="btn-g btn-s btn-d" data-sa="rm" data-v="${e(x)}">Remove</button></div>`).join("") : `<p class="mute">No folders yet.</p>`}`; };
  const sh = X.sheet({ title: "Folders", body: `<div data-list>${draw()}</div><div style="display:flex;gap:.5rem"><input class="input" name="nf" placeholder="New folder name" autocomplete="off"><button type="button" class="btn" data-sa="add">Add</button></div><p class="t2">Removing a folder keeps its files. They just lose the folder.</p>` });
  const redo = () => { sh.querySelector("[data-list]").innerHTML = draw(); }; const set = (a) => S.saveSettings({ folders: a });
  sh.querySelector("[data-sa=add]").onclick = async () => { const i = sh.querySelector("[name=nf]"), n = i.value.trim().slice(0, 40); if (!n) return; if (!folderList().includes(n)) await set([...(S.settings().folders || []), n]); i.value = ""; redo(); };
  sh.addEventListener("click", async (ev) => { const t = ev.target.closest("[data-sa=ren],[data-sa=rm]"); if (!t) return; const old = t.dataset.v;
    if (t.dataset.sa === "rm") { if (!confirm(`Remove folder "${old}"? Its files are kept.`)) return; for (const s of F.all().filter((x) => x.folder === old)) await S.patch(s.id, { folder: "" }); await set((S.settings().folders || []).filter((x) => x !== old)); if (V.folder === "f:" + old) V.folder = "all"; }
    else { const n = (prompt("New name", old) || "").trim().slice(0, 40); if (!n || n === old) return; for (const s of F.all().filter((x) => x.folder === old)) await S.patch(s.id, { folder: n }); await set([...new Set((S.settings().folders || []).map((x) => (x === old ? n : x)).concat(n))]); if (V.folder === "f:" + old) V.folder = "f:" + n; }
    redo(); });
}
const picked = () => [...(V.sel || [])];
async function bulk(a) {
  const ids = picked(); if (!ids.length) return;
  if (a === "bzip") { try { X.toast("Preparing zip…", null); const z = await F.zipOf(ids); F.save(z, `sources-${X.today()}.zip`); X.toast("Zip ready", "ok"); } catch (x) { X.toast(x.message, "err"); } return; }
  if (a === "btrash") { for (const id of ids) await F.trash(id); X.toast(`${ids.length} moved to trash`, null); }
  else if (a === "bres") { for (const id of ids) await F.restore(id); X.toast("Restored", "ok"); }
  else if (a === "bdel") { if (!confirm(`Delete ${ids.length} file${ids.length > 1 ? "s" : ""} forever?`)) return; for (const id of ids) await F.destroy(id); X.toast("Deleted", null); }
  else if (a === "btag") { const t = tagsOf(prompt("Tags to add, separated by commas") || ""); if (!t.length) return; for (const id of ids) await S.patch(id, { tags: [...new Set([...(F.get(id).tags || []), ...t])] }); X.toast("Tagged", "ok"); }
  else if (a === "bmove") return moveSheet(ids);
  V.sel = new Set(); X.render();
}
function moveSheet(ids) {
  X.sheet({ title: `Move ${ids.length} file${ids.length > 1 ? "s" : ""}`, submit: "Move", body: `<label class="fld"><span>Folder</span><select class="input" name="folder"><option value="">No folder</option>${folderList().map((f) => `<option value="${e(f)}">${e(f)}</option>`).join("")}</select></label>${X.fld("Or new folder", "newf", "", 'placeholder="Name"')}`,
    onSubmit: async (fd) => { const nf = fd.get("newf").trim(), f = nf || fd.get("folder"); if (nf && !(S.settings().folders || []).includes(nf)) await S.saveSettings({ folders: [...(S.settings().folders || []), nf] }); for (const id of ids) await S.patch(id, { folder: f }); V.sel = new Set(); X.toast("Moved", "ok"); } });
}

// ---------- events ----------
function wire() {
  document.addEventListener("click", async (ev) => {
    const t = ev.target.closest("[data-src]"); if (!t || t.tagName === "SELECT") return; const a = t.dataset.src, id = t.dataset.id;
    if (a === "open") { if (V.sel && isHere()) { V.sel.has(id) ? V.sel.delete(id) : V.sel.add(id); return X.render(); } return openFile(id); }
    if (a === "linked") { V.link = id; V.folder = "all"; V.tag = ""; X.closeSheet(true); if (isHere()) X.render(); else X.go("sources"); return; }
    if (a === "unlink") { V.link = ""; return X.render(); }
    if (a === "folder") { V.folder = t.dataset.v; V.sel = V.sel ? new Set() : null; return X.render(); }
    if (a === "tag") { V.tag = V.tag === t.dataset.v ? "" : t.dataset.v; return X.render(); }
    if (a === "view") { V.view = V.view === "list" ? "grid" : "list"; return X.render(); }
    if (a === "folders") return foldersSheet();
    if (a === "select") { V.sel = V.sel ? null : new Set(); return X.render(); }
    if (a === "selall") { const l = visible(); V.sel = V.sel.size === l.length ? new Set() : new Set(l.map((s) => s.id)); return X.render(); }
    if (a === "empty") { if (confirm("Delete everything in the trash forever?")) { for (const s of F.trashed()) await F.destroy(s.id); V.folder = "all"; X.toast("Trash emptied", null); X.render(); } return; }
    if (a.startsWith("b")) return bulk(a);
  });
  document.addEventListener("keydown", (ev) => { if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches?.(".sfile")) { ev.preventDefault(); ev.target.click(); } });
  document.addEventListener("change", async (ev) => {
    if (ev.target.matches("[data-srcfile]")) { const f = [...ev.target.files]; ev.target.value = ""; addFiles(f); }
    else if (ev.target.matches("[data-src=sort]")) { V.sort = ev.target.value; X.render(); }
  });
  let depth = 0; const over = (on) => document.body.classList.toggle("dropping", on && isHere());
  document.addEventListener("dragenter", (ev) => { if (isHere() && ev.dataTransfer?.types?.includes("Files")) { depth++; over(true); } });
  document.addEventListener("dragleave", () => { depth = Math.max(0, depth - 1); if (!depth) over(false); });
  document.addEventListener("dragover", (ev) => { if (isHere() && ev.dataTransfer?.types?.includes("Files")) ev.preventDefault(); });
  document.addEventListener("drop", (ev) => { if (!isHere() || !ev.dataTransfer?.files?.length) return; ev.preventDefault(); depth = 0; over(false); addFiles([...ev.dataTransfer.files]); });
  addEventListener("hashchange", () => { if (!isHere()) { V.sel = null; V.link = ""; } });
}
export const backup = F.backupZip;
