// Small synthesized sounds (Web Audio). No audio files, so nothing to download.
let ac = null, on = true, vol = 0.6;
export function sfxConfig(enabled, volume) { on = !!enabled; vol = Math.min(1, Math.max(0, volume ?? 0.6)); }
function note(f, t, d, { type = "sine", g = 0.1, to } = {}) {
  const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  const peak = g * vol * vol; a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(a).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
}
const S = {
  tap: (t) => note(1500, t, 0.04, { type: "triangle", g: 0.12 }),
  ok: (t) => { note(660, t, 0.12); note(880, t + 0.07, 0.16); },
  check: (t) => { note(880, t, 0.08, { type: "triangle" }); note(1320, t + 0.06, 0.14, { type: "triangle" }); },
  cash: (t) => [784, 988, 1175, 1568].forEach((f, i) => note(f, t + i * 0.065, 0.22, { type: "triangle", g: 0.12 })),
  del: (t) => note(340, t, 0.16, { type: "sawtooth", g: 0.05, to: 150 }),
  err: (t) => { note(200, t, 0.1, { type: "square", g: 0.04 }); note(170, t + 0.12, 0.14, { type: "square", g: 0.04 }); },
};
export function sfx(name) {
  if (!on || vol <= 0 || !S[name]) return;
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); S[name](ac.currentTime + 0.005); } catch { /* audio unavailable */ }
}
