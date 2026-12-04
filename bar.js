// Floating glass tab bar with a liquid bubble. Touch and hold, slide, release: the bubble follows the thumb and magnifies the tab under it.
import { sfx } from "./sfx.js";
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const SPRING = "cubic-bezier(.3,1.35,.45,1)";

export function mountBar(items, onGo) {
  const nav = document.createElement("nav"); nav.className = "bar"; nav.id = "bar"; nav.setAttribute("aria-label", "Main");
  nav.innerHTML = `<span class="bubble" aria-hidden="true"></span>${items.map(([k, l, svg]) => `<button type="button" data-k="${k}"><span class="bi">${svg}</span><span class="bl">${l}</span></button>`).join("")}`;
  document.body.append(nav);
  const bubble = nav.querySelector(".bubble"), btns = [...nav.querySelectorAll("button")], n = items.length;
  let active = 0, x = 0, down = false, hover = -1, anim = null, W = 0;
  const itemW = () => (W = nav.clientWidth) / n, pad = 5;
  const posOf = (i) => i * itemW() + pad;                       // left edge of the bubble when sitting on tab i
  const bw = () => itemW() - pad * 2;
  const place = (px, lift = 0, sc = 1, sy = 1) => { bubble.style.transform = `translate3d(${px}px,${-lift}px,0) scale(${sc},${sy})`; };
  const mag = (cx) => { btns.forEach((b, i) => { const d = Math.abs(cx - (i + 0.5) * itemW()) / itemW(); b.style.setProperty("--s", (1 + 0.32 * Math.exp(-d * d * 2.2)).toFixed(3)); }); };
  const unmag = () => btns.forEach((b) => b.style.removeProperty("--s"));
  const near = (cx) => Math.max(0, Math.min(n - 1, Math.floor(cx / itemW())));
  const mark = (i) => btns.forEach((b, j) => { b.toggleAttribute("aria-current", j === i); if (j === i) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); b.classList.toggle("hot", j === hover); });
  function size() { bubble.style.width = `${bw()}px`; }
  function snap(i, animate = true) {
    const from = x, to = posOf(i); x = to; anim?.cancel();
    if (animate && !reduce() && Math.abs(from - to) > 1) {
      const dist = Math.abs(to - from) / itemW(), mid = from + (to - from) * 0.55;
      anim = bubble.animate([{ transform: `translate3d(${from}px,${down ? -16 : 0}px,0) scale(${down ? 1.3 : 1},${down ? 1.3 : 1})`, easing: "ease-out" }, { transform: `translate3d(${mid}px,-5px,0) scale(${1 + Math.min(0.35, 0.12 * dist + 0.1)},${0.86})`, offset: 0.42 }, { transform: `translate3d(${to}px,0,0) scale(1,1)`, easing: SPRING }], { duration: 560 });
      anim.onfinish = () => { place(to); anim = null; }; place(to);
    } else place(to);
  }
  function setActive(k, animate = true) { const i = Math.max(0, items.findIndex((it) => it[0] === k)); const changed = i !== active; active = i; hover = -1; mark(i); size(); if (changed || !bubble.style.transform) snap(i, animate && changed); else if (!down) place(posOf(i)); }

  const cx = (ev) => Math.max(0, Math.min(W, ev.clientX - nav.getBoundingClientRect().left));
  nav.addEventListener("pointerdown", (ev) => {
    if (ev.button > 0) return; down = true; nav.setPointerCapture(ev.pointerId); nav.classList.add("down"); anim?.cancel(); itemW();
    const c = cx(ev), i = near(c); hover = i; x = Math.max(posOf(0), Math.min(posOf(n - 1), c - bw() / 2)); place(x, 18, 1.28, 1.28); mag(c); mark(active); navigator.vibrate?.(6);
  });
  nav.addEventListener("pointermove", (ev) => {
    if (!down) return; const c = cx(ev); const nx = Math.max(posOf(0), Math.min(posOf(n - 1), c - bw() / 2)); const v = Math.abs(nx - x); x = nx;
    place(x, 18, 1.28 + Math.min(0.1, v / 40), 1.28 - Math.min(0.08, v / 60)); mag(c); const i = near(c); if (i !== hover) { hover = i; mark(active); sfx("tap"); navigator.vibrate?.(4); }
  });
  const end = (ev, cancel) => {
    if (!down) return; down = false; nav.classList.remove("down"); unmag(); const i = cancel ? active : near(cx(ev)); hover = -1;
    const was = active; active = i; mark(i); snapFrom(x, i); if (!cancel && (i !== was || true)) { sfx("tap"); onGo(items[i][0]); }
  };
  function snapFrom(from, i) { x = from; const to = posOf(i); x = to; anim?.cancel(); if (reduce()) return place(to); anim = bubble.animate([{ transform: `translate3d(${from}px,-18px,0) scale(1.28,1.28)` }, { transform: `translate3d(${to}px,0,0) scale(1,1)`, easing: SPRING }], { duration: 520 }); anim.onfinish = () => { place(to); anim = null; }; place(to); }
  nav.addEventListener("pointerup", (ev) => end(ev, false)); nav.addEventListener("pointercancel", (ev) => end(ev, true));
  nav.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { const b = ev.target.closest("button"); if (b) { ev.preventDefault(); onGo(b.dataset.k); } } });
  nav.addEventListener("contextmenu", (ev) => ev.preventDefault());
  addEventListener("resize", () => { size(); if (!down) { x = posOf(active); place(x); } });
  return { set: (k) => setActive(k) };
}
