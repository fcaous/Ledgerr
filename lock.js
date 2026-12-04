// App lock: PIN with an on-screen keypad, plus fingerprint / face unlock through the device's own WebAuthn prompt.
// This stops other people opening the app on your phone. It does not encrypt the data stored on the device.
const b64 = (u8) => btoa(String.fromCharCode(...new Uint8Array(u8))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
export const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function bioSupported() { try { return !!(window.PublicKeyCredential && navigator.credentials && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())); } catch { return false; } }
export async function enrollBio(S) {
  const c = await navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: "Ledger" }, user: { id: rnd(16), name: "ledger", displayName: "Ledger" }, pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" }, timeout: 60000, attestation: "none" } });
  if (!c) throw new Error("Fingerprint setup was cancelled."); await S.setMeta("bio", { id: b64(c.rawId), at: Date.now() });
}
export const removeBio = (S) => S.delMeta("bio");
export async function tryBio(S) {
  const bio = S.getMeta("bio", null); if (!bio) return false;
  try { const a = await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: "public-key", id: unb64(bio.id), transports: ["internal"] }], userVerification: "required", timeout: 60000 } }); return !!a; } catch { return false; }
}
export async function checkBio(S) { return tryBio(S); }

let open = false;
/** Shows the lock screen if a PIN or fingerprint is set. Resolves when unlocked. */
export function lockScreen({ S, sfx, logo }) {
  const pin = S.getMeta("pin", null), bio = S.getMeta("bio", null); if ((!pin && !bio) || open || document.querySelector(".lock")) return Promise.resolve();
  open = true; document.documentElement.classList.add("locked");
  return new Promise((done) => {
    const d = document.createElement("div"); d.className = "lock"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Ledger is locked");
    d.innerHTML = `<div class="lock-in"><div class="brand lock-brand">${logo}Ledger</div><p class="mute" data-m>${pin ? "Enter your PIN" : "Locked"}</p>
      ${pin ? `<div class="dots" data-dots>${Array.from({ length: pin.len }, () => "<i></i>").join("")}</div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<button type="button" data-k="${k}">${k}</button>`).join("")}<button type="button" data-fp aria-label="Use fingerprint" ${bio ? "" : "disabled class=ghost"}>${FP}</button><button type="button" data-k="0">0</button><button type="button" data-bk aria-label="Delete">${BK}</button></div>` : ""}
      ${!pin && bio ? `<button type="button" class="btn" data-fp style="margin:auto">${FP} Unlock with fingerprint</button>` : ""}</div>`;
    document.body.append(d); let v = "", wrong = 0, until = 0; const m = d.querySelector("[data-m]"), dots = d.querySelector("[data-dots]");
    const unlock = () => { sfx("ok"); d.classList.add("gone"); document.documentElement.classList.remove("locked"); setTimeout(() => { d.remove(); open = false; done(); }, 220); };
    const paint = () => dots?.querySelectorAll("i").forEach((i, k) => i.classList.toggle("on", k < v.length));
    const fp = async () => { if (await tryBio(S)) unlock(); else if (bio) m.textContent = pin ? "Fingerprint didn't work. Enter your PIN." : "Fingerprint didn't work. Try again."; };
    const press = async (k) => {
      if (Date.now() < until) { m.textContent = `Too many tries. Wait ${Math.ceil((until - Date.now()) / 1000)}s.`; return; }
      v += k; paint(); if (v.length < pin.len) return;
      if ((await sha(pin.salt + v)) === pin.hash) unlock(); else { sfx("err"); wrong++; v = ""; dots.classList.remove("shake"); void dots.offsetWidth; dots.classList.add("shake"); setTimeout(paint, 280); m.textContent = wrong >= 5 ? "Too many tries. Wait 30s." : "Wrong PIN"; if (wrong >= 5) { until = Date.now() + 30000; wrong = 0; } }
    };
    d.addEventListener("click", (ev) => { const t = ev.target.closest("button"); if (!t) return; sfx("tap"); navigator.vibrate?.(5); if (t.dataset.k != null) press(t.dataset.k); else if (t.hasAttribute("data-bk")) { v = v.slice(0, -1); paint(); } else if (t.hasAttribute("data-fp") && !t.disabled) fp(); });
    addEventListener("keydown", function h(ev) { if (!d.isConnected) return removeEventListener("keydown", h); if (/^\d$/.test(ev.key) && pin) press(ev.key); else if (ev.key === "Backspace") { v = v.slice(0, -1); paint(); } });
    if (bio) setTimeout(fp, 250);
  });
}
const FP = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 11v3.5c0 2-.5 3.6-1.5 5M8 14.5c0 2.2-.4 3.8-1.2 5M16 13c0 3-.5 5.4-1.8 7.3"/><path d="M5 10a7 7 0 0 1 14 0v1.5M8.5 7.6A4.5 4.5 0 0 1 16.5 10v1.6"/><path d="M19 16c0 1.6-.2 2.8-.6 4M12 8.2A1.8 1.8 0 0 0 10.2 10"/></svg>`;
const BK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6H9l-6 6 6 6h11a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1zM15 10l-4 4M11 10l4 4"/></svg>`;
