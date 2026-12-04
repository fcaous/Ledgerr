// Tiny zip writer (store, no compression) and reader (file names only). No libraries.
const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export const crc32 = (u8) => { let c = ~0; for (let i = 0; i < u8.length; i++) c = T[(c ^ u8[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
const enc = new TextEncoder();
function dosTime(d) { return [((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff, (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff]; }
/** files: [{name, data: Uint8Array}] -> Blob. Names are made unique and safe. */
export function makeZip(files) {
  const parts = [], central = []; let off = 0; const used = new Set(); const [tm, dt] = dosTime(new Date());
  for (const f of files) {
    let name = String(f.name || "file").split("/").map((g) => g.replace(/[\\:*?"<>|\x00-\x1f]/g, "_").replace(/^\.+/, "_")).filter(Boolean).join("/") || "file"; if (used.has(name.toLowerCase())) { const i = name.lastIndexOf("."), b = i > 0 ? name.slice(0, i) : name, x = i > 0 ? name.slice(i) : ""; let n = 2; while (used.has(`${b} (${n})${x}`.toLowerCase())) n++; name = `${b} (${n})${x}`; } used.add(name.toLowerCase());
    const nb = enc.encode(name), crc = crc32(f.data), sz = f.data.length;
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, tm, true); h.setUint16(12, dt, true); h.setUint32(14, crc, true); h.setUint32(18, sz, true); h.setUint32(22, sz, true); h.setUint16(26, nb.length, true); h.setUint16(28, 0, true);
    parts.push(h.buffer, nb, f.data);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, tm, true); c.setUint16(14, dt, true); c.setUint32(16, crc, true); c.setUint32(20, sz, true); c.setUint32(24, sz, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
    central.push(c.buffer, nb); off += 30 + nb.length + sz;
  }
  const csz = central.reduce((a, b) => a + (b.byteLength ?? b.length), 0); const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, csz, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, end.buffer], { type: "application/zip" });
}
/** Lists entries of any zip (store or deflate) from its central directory. Returns [{name, size}] or null if it is not a zip. */
export async function listZip(blob, limit = 500) {
  try {
    const tail = new Uint8Array(await blob.slice(Math.max(0, blob.size - 66000)).arrayBuffer()); let e = -1;
    for (let i = tail.length - 22; i >= 0; i--) if (tail[i] === 0x50 && tail[i + 1] === 0x4b && tail[i + 2] === 5 && tail[i + 3] === 6) { e = i; break; }
    if (e < 0) return null; const dv = new DataView(tail.buffer); const n = dv.getUint16(e + 10, true), size = dv.getUint32(e + 12, true), start = dv.getUint32(e + 16, true);
    if (start === 0xffffffff || size > 8e6) return null; const cd = new DataView(await blob.slice(start, start + size).arrayBuffer()); const out = []; let p = 0;
    for (let i = 0; i < Math.min(n, limit) && p + 46 <= cd.byteLength; i++) { const nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true); const name = new TextDecoder().decode(new Uint8Array(cd.buffer, p + 46, nl)); out.push({ name, size: cd.getUint32(p + 24, true) }); p += 46 + nl + xl + cl; }
    out.total = n; return out;
  } catch { return null; }
}
/** Reads every file of a zip (store or deflate). Returns [{name, data: Uint8Array}]. */
export async function readZip(blob) {
  const buf = new Uint8Array(await blob.arrayBuffer()), dv = new DataView(buf.buffer); let e = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("This is not a zip file."); const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = [];
  for (let i = 0; i < n; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break; const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl; if (name.endsWith("/")) continue;
    const ln = dv.getUint16(lo + 26, true), lx = dv.getUint16(lo + 28, true), raw = buf.subarray(lo + 30 + ln + lx, lo + 30 + ln + lx + csz);
    let data; if (meth === 0) data = raw; else if (meth === 8) data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()); else continue;
    out.push({ name, data });
  }
  return out;
}
