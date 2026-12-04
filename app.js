import * as C from "./calc.js";
import * as S from "./db.js";
import * as X from "./crypto.js";
import { sfx, sfxConfig } from "./sfx.js";
import * as SRC from "./sources.js";
import * as F from "./files.js";
import { mountBar } from "./bar.js";
import * as L from "./lock.js";

const root = document.getElementById("root");
const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const IC = {
  home: "M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z", trade: "M7 7h13m0 0-3-3m3 3-3 3M17 17H4m0 0 3-3m-3 3 3 3", todo: "m5 12 4.5 4.5L19 7", money: "M3 7h18v11H3zM3 11h18M16 14.5h2",
  more: "M5 12h.01M12 12h.01M19 12h.01", plus: "M12 5v14M5 12h14", chart: "M4 20V10m6 10V4m6 16v-7m4 7H2", target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-5a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2l-1-2-3 1 .5 2L5.5 8.5 3.5 8l-1 3 2 1v1l-2 1 1 3 2-.5 1.5 1.5-.5 2 3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3-2-1z", close: "M6 6l12 12M18 6 6 18", wallet: "M3 7a2 2 0 0 1 2-2h13v4M3 7v10a2 2 0 0 0 2 2h16V9H5a2 2 0 0 1-2-2zm13 6h2", refresh: "M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6", chevL: "m15 5-7 7 7 7", chevR: "m9 5 7 7-7 7", pen: "M4 20h4L19 9l-4-4L4 16z",
  check: "m5 12 4.5 4.5L19 7", clip: "M21 11.5 12.5 20a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8", upload: "M12 16V4m0 0-4 4m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3", download: "M12 4v12m0 0-4-4m4 4 4-4M4 20h16", folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", share: "M12 3v12m0-12L8 7m4-4 4 4M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7", pin: "M9 4h6l-1 6 3 3H7l3-3zM12 13v7", grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01", files: "M6 3h8l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5", pie: "M12 3v9h9a9 9 0 1 1-9-9zM15 3.5A9 9 0 0 1 20.5 9H15z", lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3", piggy: "M5 11a7 6 0 0 1 12-3h3v4l-2 1-1 4h-3l-.5-1.5h-4L9 17H6l-1-4zM15 10.5h.01",
};
const ic = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const LOGO = `<svg viewBox="0 0 512 512" aria-hidden="true"><path d="M148 140v232h140" fill="none" stroke="currentColor" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/><path d="M208 300l60-70 44 40 56-80" fill="none" stroke="var(--c1)" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

let cfg = S.settings();
const money = (n, cur = cfg.base) => { n = n || 0; try { return new Intl.NumberFormat(undefined, { style: "currency", currency: cur, maximumFractionDigits: Math.abs(n) >= 1000 ? 0 : 2 }).format(n); } catch { return `${cur} ${n.toFixed(2)}`; } };
const sign = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + money(Math.abs(n));
const cls = (n) => (n > 0 ? "ok" : n < 0 ? "bad" : "mute");
const mname = (m) => { const [y, mo] = m.split("-").map(Number); return new Date(y, mo - 1, 1).toLocaleString(undefined, { month: "long", year: "numeric" }); };
const dlabel = (d) => { if (!d) return "No date"; const t = C.today(); if (d === t) return "Today"; if (d === C.addDays(t, 1)) return "Tomorrow"; if (d === C.addDays(t, -1)) return "Yesterday"; return C.parse(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: C.parse(d).getFullYear() === new Date().getFullYear() ? undefined : "numeric" }); };
const CURS = ["USD", "EUR", "GBP", "CAD", "AUD", "SEK", "NOK", "DKK", "CHF", "PLN", "JPY"];

// ---------- routing ----------
const NAV = [["home", "Overview", "home"], ["trade", "Sales & stock", "trade"], ["todo", "To-do", "todo"], ["money", "Money", "money"], ["budget", "Budgets", "pie"], ["sources", "Sources", "files"], ["reports", "Reports", "chart"], ["goals", "Goals", "target"], ["settings", "Settings", "gear"]];
const BAR = [["home", "Home", "home"], ["trade", "Trade", "trade"], ["todo", "To-do", "todo"], ["money", "Money", "money"], ["sources", "Files", "files"], ["more", "More", "more"]];
let bar = null;
const route = () => { const p = (location.hash.replace(/^#\/?/, "") || "home").split("/"); return { page: p[0], tab: p[1] }; };
const go = (h) => { location.hash = "#/" + h; };
let reportMonth = C.shiftMonth(C.monthOf(C.today()), -1);
let installEvt = null, navFlag = true, lastTick = null, cxBusy = false;

// ---------- render ----------
function render() {
  const enter = navFlag; navFlag = false; cfg = S.settings(); sfxConfig(cfg.sound !== false, cfg.vol); document.documentElement.dataset.theme = cfg.theme; document.querySelector('meta[name="theme-color"]').content = cfg.theme === "cream" ? "#f3efe6" : "#1c1c1a";
  const { page, tab } = route(); const fn = PAGES[page] || PAGES.home; const out = fn(tab);
  const act = page === "more" || ["reports", "goals", "settings"].includes(page) ? "more" : page; const st = S.syncStatus.state;
  const keepY = window.scrollY; const on = (k) => (k === "budget" ? page === "money" && tab === "budget" : k === "money" ? page === "money" && tab !== "budget" : page === k);
  root.innerHTML = `<div class="app">
    <nav class="side" aria-label="Main"><div class="brand">${LOGO}Ledger</div>${NAV.map(([k, l, i]) => `<button class="nav-i" data-go="${k === "budget" ? "money/budget" : k}" ${on(k) ? 'aria-current="page"' : ""}>${ic(i)}${l}</button>`).join("")}<div class="grow"></div><button class="nav-i" data-a="quick">${ic("pen")}Quick add</button><p class="t2" style="padding:.5rem .75rem"><span class="dot" data-s="${st}"></span>${syncLabel()}</p></nav>
    <div><div class="mbar"><div class="brand">${LOGO}Ledger</div><div style="display:flex;align-items:center"><span class="t2" style="margin-right:.25rem"><span class="dot" data-s="${st}"></span></span><button class="btn-g btn-s" data-a="quick">${ic("pen")}Quick add</button></div></div>
    <main class="main${enter ? " enter" : ""}" id="main"><div class="pagehead"><div><h1>${out.title}</h1>${out.sub ? `<p class="sub">${out.sub}</p>` : ""}</div></div>${out.body}</main></div>
    ${out.fab ? `<button class="btn fab" data-a="${out.fab[0]}" ${out.fab[2] ? `data-arg="${out.fab[2]}"` : ""}>${ic("plus")}${out.fab[1]}</button>` : ""}</div>`;
  window.scrollTo(0, keepY); bar?.set(act); if (page === "sources") SRC.after();
  if (enter) { document.querySelectorAll("#main .pagehead,.fig,.row,.seg,.empty,.msg,.chart,.alloc").forEach((el, i) => el.style.setProperty("--i", Math.min(i, 16))); countUp(); }
  if (page === "home" && rows("wallet").length) refreshCrypto(false, 300000); else if (page === "money" && tab === "crypto" && enter && rows("wallet").length) refreshCrypto(true);
}
function countUp() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll("[data-count]").forEach((el) => { const to = +el.dataset.count, t0 = performance.now(); const f = (t) => { const k = Math.min(1, (t - t0) / 800), e3 = 1 - (1 - k) ** 3; el.textContent = money(to * e3); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
}
function syncLabel() { const s = S.syncStatus; if (!S.session()) return "Saved on this device"; return ({ ok: "Synced", syncing: "Syncing", offline: "Offline, will sync", error: "Sync problem", off: "Not synced yet" })[s.state] || ""; }
const recs = () => S.records();
const rows = (k) => C.rows(recs(), k);
const empty = (t, s) => `<div class="empty"><b>${t}</b>${s}</div>`;

function spark(vals, color = "var(--text)") {
  const max = Math.max(...vals, 0), min = Math.min(...vals, 0), rng = max - min || 1;
  const pts = "M" + vals.map((v, i) => `${(i / Math.max(vals.length - 1, 1)) * 100} ${32 - ((v - min) / rng) * 30}`).join(" L");
  return `<svg class="spark" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path d="${pts}" pathLength="1" fill="none" stroke="${color}" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
function delta(a, b) { if (!b) return ""; const p = ((a - b) / Math.abs(b)) * 100; return `<p class="d ${cls(p)}">${p >= 0 ? "▲" : "▼"} ${Math.abs(p).toFixed(0)}% vs month before</p>`; }

// ---------- pages ----------
const PAGES = {
  home() {
    const R = recs(), T = C.today(), M = C.monthOf(T), L = C.shiftMonth(M, -1);
    const cur = C.summary(R, M), last = C.summary(R, L), prev = C.summary(R, C.shiftMonth(M, -2));
    const has = R.some((r) => !r.deleted && r.kind !== "setting");
    if (!has) return { title: "Overview", body: empty("Nothing here yet", `Tap <b style="display:inline">Quick add</b> and type something like <span class="mono">sold 3 diamond for 12</span>,<br>or add a purchase to start.`) + `<div style="text-align:center"><button class="btn" data-a="purchase">Add first purchase</button></div>` };
    const d30 = C.daily(R, 30).map((x) => x.v), stk = C.stock(rows("purchase"), rows("sale")), tied = stk.reduce((a, s) => a + s.tied, 0), stale = stk.filter((s) => s.age >= cfg.staleDays);
    const pays = rows("paycheck").filter((p) => p.status !== "received").sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
    const todos = rows("todo").filter((t) => !t.done && t.due && t.due <= T).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
    const goals = rows("goal"); const fc = C.forecast(R, 30, +cfg.balance || 0);
    return { title: "Overview", sub: new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }), fab: ["quick", "Quick add"], body: `
      <div class="figs">
        <div class="fig"><p class="l">Income in ${mname(L).split(" ")[0]}</p><p class="v" data-count="${last.income}">${money(last.income)}</p>${delta(last.income, prev.income)}</div>
        <div class="fig"><p class="l">Income this month</p><p class="v" data-count="${cur.income}">${money(cur.income)}</p>${spark(d30, "var(--c2)")}</div>
        <div class="fig"><p class="l">Profit this month</p><p class="v ${cls(cur.profit)}" data-count="${cur.profit}">${money(cur.profit)}</p><p class="d mute">${cur.count} sale${cur.count === 1 ? "" : "s"}</p></div>
        <div class="fig"><p class="l">Spent this month</p><p class="v" data-count="${cur.spent}">${money(cur.spent)}</p><p class="d mute">${money(tied)} sitting in stock</p></div>
      </div>
      ${stale.length ? `<div class="msg" style="margin-top:1rem"><span class="warn">${stale.length} item${stale.length > 1 ? "s" : ""} unsold for ${cfg.staleDays}+ days.</span> <button class="btn-g btn-s" data-go="trade/stock" style="margin-left:.5rem">See stock</button></div>` : ""}
      ${goals.length ? `<section class="sec"><div class="sec-h"><h2>Goals this month</h2></div>${goals.map((g) => { const p = C.goalProgress(g, R, M); return `<div style="margin-bottom:1rem"><div style="display:flex;justify-content:space-between"><span>${e(g.title)}</span><span class="mono mute">${g.metric === "sales" ? p.v : money(p.v)} / ${g.metric === "sales" ? g.target : money(g.target)}</span></div><div class="bar-t"><i style="width:${p.pct}%"></i></div></div>`; }).join("")}</section>` : ""}
      ${homeBudgets(R, M)}${SRC.homeSection()}
      ${cryptoHome()}
      <section class="sec"><div class="sec-h"><h2>Next paychecks</h2><button class="btn-text mute" data-go="money">All</button></div>
        ${pays.length ? pays.map(payRow).join("") : `<p class="mute">None planned. Add one under Money.</p>`}</section>
      <section class="sec"><div class="sec-h"><h2>Due now</h2><button class="btn-text mute" data-go="todo">All</button></div>
        ${todos.length ? todos.map(todoRow).join("") : `<p class="mute">Nothing due today.</p>`}</section>
      <section class="sec"><div class="sec-h"><h2>Next 30 days</h2><button class="btn-text mute" data-go="money/forecast">Details</button></div>${forecastChart(fc)}</section>` };
  },

  trade(tab = "sales") {
    const R = recs(), buys = rows("purchase"), sales = rows("sale"), by = C.mapById(buys);
    const seg = `<div class="seg" role="tablist">${[["sales", "Sales"], ["buys", "Purchases"], ["stock", "Stock"]].map(([k, l]) => `<button aria-pressed="${tab === k}" data-go="trade/${k}">${l}</button>`).join("")}</div>`;
    const search = `<input class="input" type="search" placeholder="Search" data-search style="margin-bottom:.5rem" aria-label="Search">`;
    if (tab === "buys") return { title: "Purchases", fab: ["purchase", "Purchase"], body: seg + search + (buys.length ? buys.sort((a, b) => b.date.localeCompare(a.date)).map((p) => `<div class="row tap" data-a="purchase" data-id="${p.id}" data-q="${e((p.item + " " + (p.where || "")).toLowerCase())}"><div class="fill"><p class="t1 trunc">${p.qty} × ${e(p.item)}</p><p class="t2 trunc">${e(p.where || "")}${p.where ? " · " : ""}${dlabel(p.date)}</p></div><div class="r mono">${money(C.buyCost(p))}</div></div>`).join("") : empty("No purchases yet", "Record what you buy, with the exact price.")) };
    if (tab === "stock") { const st = C.stock(buys, sales); return { title: "Stock", sub: `${money(st.reduce((a, s) => a + s.tied, 0))} tied up in unsold items`, body: seg + search + (st.length ? st.map((s) => `<div class="row" data-q="${e(s.item.toLowerCase())}"><div class="fill"><p class="t1 trunc">${s.left} × ${e(s.item)}${s.age >= cfg.staleDays ? `<span class="pill warn">${s.age} days</span>` : ""}</p><p class="t2 trunc">Bought ${dlabel(s.date)} · ${money(C.unitCost(s))} each · ${money(s.tied)} tied up</p></div><button class="btn-g btn-s" data-a="sale" data-from="${s.id}">Sell</button></div>`).join("") : empty("Nothing in stock", "Items you bought and haven't sold show up here.")) }; }
    return { title: "Sales", fab: ["sale", "Sale"], body: seg + search + (sales.length ? sales.sort((a, b) => b.date.localeCompare(a.date)).map((s) => { const p = C.profit(s, by); return `<div class="row tap" data-a="sale" data-id="${s.id}" data-q="${e((s.item + " " + (s.buyer || "") + " " + (s.platform || "")).toLowerCase())}"><div class="fill"><p class="t1 trunc">${s.qty} × ${e(s.item)}${s.status === "pending" ? '<span class="pill warn">pending</span>' : ""}</p><p class="t2 trunc">${[s.buyer, s.platform, dlabel(s.date)].filter(Boolean).map(e).join(" · ")}</p></div><div class="r"><p class="mono">${money(C.rev(s) - C.fee(s))}</p>${s.purchaseId ? `<p class="t2 mono ${cls(p)}">${sign(p)} profit</p>` : `<p class="t2">no cost linked</p>`}</div></div>`; }).join("") : empty("No sales yet", "Record each sale and link it to what you bought.")) };
  },

  todo() {
    const all = rows("todo"), T = C.today(); const open = all.filter((t) => !t.done).sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
    const done = all.filter((t) => t.done).sort((a, b) => (b.doneAt || "").localeCompare(a.doneAt || "")).slice(0, 15);
    return { title: "To-do", sub: `${open.length} open${open.filter((t) => t.due && t.due < T).length ? `, <span class="bad">${open.filter((t) => t.due < T).length} overdue</span>` : ""}`, fab: ["todo", "Task"], body: (open.length ? open.map(todoRow).join("") : empty("All clear", "Add what you need to do.")) + (done.length ? `<section class="sec"><h2>Done</h2>${done.map(todoRow).join("")}</section>` : "") };
  },

  money(tab = "pay") {
    const seg = `<div class="seg">${[["pay", "Paychecks"], ["bills", "Bills"], ["budget", "Budgets"], ["forecast", "Forecast"], ["crypto", "Crypto"]].map(([k, l]) => `<button aria-pressed="${tab === k}" data-go="money/${k}">${l}</button>`).join("")}</div>`;
    if (tab === "crypto") return cryptoPage(seg);
    if (tab === "budget") return budgetPage(seg);
    if (tab === "bills") { const b = rows("bill").sort((a, c) => a.day - c.day); return { title: "Bills", sub: "Monthly costs. They reduce your forecast.", fab: ["bill", "Bill"], body: seg + (b.length ? b.map((x) => `<div class="row tap" data-a="bill" data-id="${x.id}"><div class="fill"><p class="t1">${e(x.name)}</p><p class="t2">Every month on the ${x.day}${["th", "st", "nd", "rd"][x.day % 10 > 3 || [11, 12, 13].includes(x.day) ? 0 : x.day % 10]}</p></div><div class="r mono">${money(x.amount * (x.rate || 1))}</div></div>`).join("") : empty("No bills", "Add rent, subscriptions and other fixed costs.")) }; }
    if (tab === "forecast") {
      const fc = C.forecast(recs(), 45, +cfg.balance || 0), low = fc.reduce((m, x) => (x.cum < m.cum ? x : m), fc[0]); const ev = fc.filter((x) => x.items.length);
      return { title: "Forecast", sub: `Next 45 days from a balance of ${money(+cfg.balance || 0)}. Change it in Settings.`, body: seg + forecastChart(fc) + `<p style="margin:1rem 0">${low.cum < 0 ? `<span class="bad">Tight spot:</span> you'd dip to ${money(low.cum)} on ${dlabel(low.d)}.` : `Lowest point is ${money(low.cum)} on ${dlabel(low.d)}.`}</p>` + (ev.length ? ev.map((x) => x.items.map((i) => `<div class="row"><div class="fill"><p class="t1 trunc">${e(i.label)}</p><p class="t2">${dlabel(x.d)}</p></div><div class="r mono ${cls(i.v)}">${sign(i.v)}</div></div>`).join("")).join("") : empty("Nothing planned", "Add paychecks and bills to see your cash flow.")) };
    }
    const ex = rows("paycheck").filter((p) => p.status !== "received").sort((a, b) => a.date.localeCompare(b.date)), rc = rows("paycheck").filter((p) => p.status === "received").sort((a, b) => (b.receivedDate || "").localeCompare(a.receivedDate || "")).slice(0, 12);
    return { title: "Paychecks", fab: ["paycheck", "Paycheck"], body: seg + `<h2>Expected</h2>` + (ex.length ? ex.map(payRow).join("") : `<p class="mute">Nothing expected. Add the next one.</p>`) + (rc.length ? `<section class="sec"><h2>Received</h2>${rc.map((p) => `<div class="row tap" data-a="paycheck" data-id="${p.id}"><div class="fill"><p class="t1">${e(p.name)}</p><p class="t2">${dlabel(p.receivedDate)}${p.receivedAmount != null && p.receivedAmount !== p.amount ? ` · expected ${money(p.amount * (p.rate || 1))}` : ""}</p></div><div class="r mono ok">${money((p.receivedAmount ?? p.amount) * (p.rate || 1))}</div></div>`).join("")}</section>` : "") };
  },

  reports() {
    const R = recs(), M = reportMonth, s = C.summary(R, M), by = C.mapById(rows("purchase")), prev = C.summary(R, C.shiftMonth(M, -1));
    const items = C.groupBy(s.paid, (x) => x.item.trim().toLowerCase(), (x) => C.profit(x, by)), plats = C.groupBy(s.paid, (x) => x.platform || "Other", (x) => C.rev(x) - C.fee(x));
    const label = (k) => (s.paid.find((x) => x.item.trim().toLowerCase() === k) || { item: k }).item;
    return { title: "Reports", body: `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:.5rem"><button class="btn-g btn-s" data-a="rm" data-n="-1" aria-label="Previous month">${ic("chevL")}</button><b>${mname(M)}</b><button class="btn-g btn-s" data-a="rm" data-n="1" aria-label="Next month" ${M >= C.monthOf(C.today()) ? "disabled" : ""}>${ic("chevR")}</button></div>
      <div class="figs"><div class="fig"><p class="l">Income</p><p class="v" data-count="${s.income}">${money(s.income)}</p>${delta(s.income, prev.income)}</div><div class="fig"><p class="l">Profit</p><p class="v ${cls(s.profit)}" data-count="${s.profit}">${money(s.profit)}</p></div><div class="fig"><p class="l">Sales income</p><p class="v" data-count="${s.salesIncome}">${money(s.salesIncome)}</p><p class="d mute">${s.count} sales</p></div><div class="fig"><p class="l">Paychecks</p><p class="v" data-count="${s.payIncome}">${money(s.payIncome)}</p><p class="d mute">Spent ${money(s.spent)} on ${s.buys} purchases</p></div></div>
      <section class="sec"><h2>Best sellers by profit</h2>${items.length ? items.slice(0, 8).map((x) => `<div class="row"><div class="fill t1 trunc">${e(label(x.k))}</div><div class="t2">${x.n} sold</div><div class="r mono ${cls(x.v)}" style="min-width:5rem">${sign(x.v)}</div></div>`).join("") : `<p class="mute">No sales this month.</p>`}</section>
      <section class="sec"><h2>By platform</h2>${plats.length ? plats.map((x) => `<div class="row"><div class="fill t1">${e(x.k)}</div><div class="t2">${x.n} sold</div><div class="r mono" style="min-width:5rem">${money(x.v)}</div></div>`).join("") : `<p class="mute">No sales this month.</p>`}</section>
      <section class="sec" style="display:flex;gap:.5rem;flex-wrap:wrap"><button class="btn" data-a="share">Share report</button><button class="btn-g" data-a="csv" data-m="${M}">Export month (CSV)</button><button class="btn-g" data-a="csv">Export everything</button></section>` };
  },

  goals() {
    const g = rows("goal"), M = C.monthOf(C.today()), sv = rows("saving").sort((x, y) => (x.deadline || "9999").localeCompare(y.deadline || "9999"));
    return { title: "Goals", sub: "Monthly targets reset each month. Savings goals keep going.", fab: ["goal", "Monthly goal"], body: `
      <div class="sec-h"><h2>Savings</h2><button class="btn-g btn-s" data-a="saving">${ic("plus")}Savings goal</button></div>
      ${sv.length ? sv.map(savingRow).join("") : `<p class="mute" style="margin-bottom:1rem">Saving for something? Add a target and an optional deadline, then put money towards it.</p>`}
      <section class="sec"><div class="sec-h"><h2>This month</h2></div>${g.length ? g.map((x) => { const p = C.goalProgress(x, recs(), M); return `<div class="row tap" data-a="goal" data-id="${x.id}" style="display:block"><div style="display:flex;justify-content:space-between"><span class="t1">${e(x.title)}</span><span class="mono mute">${x.metric === "sales" ? p.v : money(p.v)} / ${x.metric === "sales" ? x.target : money(x.target)}</span></div><div class="bar-t"><i style="width:${p.pct}%"></i></div></div>`; }).join("") : `<p class="mute">No monthly goals. Set a target for income, profit or number of sales.</p>`}</section>` };
  },

  sources() { return SRC.page(); },

  more() { return { title: "More", body: [["reports", "Reports", "Monthly numbers, best sellers, CSV export", "chart"], ["money/budget", "Budgets", "Spending against monthly limits", "pie"], ["goals", "Goals", "Monthly targets and savings goals", "target"], ["money/crypto", "Crypto", "Watch wallet balances", "wallet"], ["settings", "Settings", "Currency, sync, lock, backup", "gear"]].map(([k, l, s, i]) => `<button class="row" data-go="${k}"><span style="width:22px;display:grid">${ic(i)}</span><div class="fill"><p class="t1">${l}</p><p class="t2">${s}</p></div>${ic("chevR").replace("<svg", '<svg width="18" height="18"')}</button>`).join("") }; },

  settings() {
    const ses = S.session(), c = S.cfg(), pin = S.getMeta("pin", null), st = S.syncStatus;
    const nat = "Notification" in window ? Notification.permission : "denied";
    return { title: "Settings", body: `
      <form class="form" data-f="prefs"><h2>General</h2>
        <div class="two"><label class="fld"><span>Main currency</span><select class="input" name="base">${[...new Set([cfg.base, ...CURS])].map((x) => `<option ${x === cfg.base ? "selected" : ""}>${x}</option>`).join("")}</select></label>
        <label class="fld"><span>Theme</span><select class="input" name="theme"><option value="dark" ${cfg.theme === "dark" ? "selected" : ""}>Dark</option><option value="cream" ${cfg.theme === "cream" ? "selected" : ""}>Cream</option></select></label></div>
        <div class="two"><label class="fld"><span>Flag unsold stock after (days)</span><input class="input" name="staleDays" type="number" min="1" value="${cfg.staleDays}"></label>
        <label class="fld"><span>Cash on hand (for forecast)</span><input class="input" name="balance" type="number" step="any" value="${cfg.balance}"></label></div>
        <label class="chk"><input type="checkbox" name="sound" ${cfg.sound === false ? "" : "checked"}>Sound effects</label><label class="fld"><span>Volume</span><input name="vol" type="range" min="0" max="1" step="0.05" value="${cfg.vol ?? 0.6}" style="accent-color:var(--text)"></label>
        <div><button class="btn">Save</button></div></form>
      <section class="sec form"><h2>Sync with Supabase</h2><p class="mute">Optional. Without it everything stays on this phone. With it your data is also backed up and shared between your devices.</p>
        <p><span class="dot" data-s="${st.state}"></span>${syncLabel()}${st.at ? ` · last ${st.at.toLocaleTimeString()}` : ""}${st.error ? `<br><span class="bad">${e(st.error)}</span>` : ""}</p>
        <form class="form" data-f="sb"><label class="fld"><span>Project URL</span><input class="input" name="url" placeholder="https://xxxx.supabase.co" value="${e(c.url)}" autocapitalize="off" autocomplete="off"></label>
          <label class="fld"><span>Publishable (anon) key</span><input class="input" name="key" value="${e(c.key)}" autocapitalize="off" autocomplete="off"></label>
          ${ses ? `<p>Signed in as <b>${e(ses.email)}</b></p><div style="display:flex;gap:.5rem"><button class="btn" name="do" value="sync">Sync now</button><button class="btn-g" name="do" value="out">Sign out</button></div>` : `<label class="fld"><span>Email</span><input class="input" name="email" type="email" autocomplete="email"></label><label class="fld"><span>Password</span><input class="input" name="pw" type="password" autocomplete="current-password"></label><div style="display:flex;gap:.5rem"><button class="btn" name="do" value="in">Sign in</button><button class="btn-g" name="do" value="up">Create account</button></div>`}</form></section>
      <section class="sec form"><h2>Reminders</h2><p class="mute">Notifies you when you open the app about to-dos due or overdue and paychecks due or late.</p><div><button class="btn-g" data-a="notify">${cfg.remind && nat === "granted" ? "Reminders on. Turn off" : "Turn on reminders"}</button></div></section>
      <section class="sec form"><h2>App lock</h2><p class="mute">Asks for your PIN or fingerprint when the app opens and when you come back to it. It keeps other people out of the app on this phone.</p>
        <div style="display:flex;gap:.5rem;flex-wrap:wrap"><button class="btn-g" data-a="pin">${pin ? "Change or remove PIN" : "Set a PIN"}</button><button class="btn-g" data-a="bio" ${pin && bioOK ? "" : "disabled"}>${S.getMeta("bio", null) ? "Turn off fingerprint" : "Use fingerprint"}</button></div>
        <p class="t2">${!bioOK ? "Fingerprint isn't available here. It needs the installed app or an https address, and a phone with a fingerprint or screen lock." : !pin ? "Set a PIN first. It is your backup if the fingerprint doesn't work." : S.getMeta("bio", null) ? "Fingerprint is on. Your PIN still works too." : "Fingerprint or face unlock uses your phone's own prompt."}</p>
        <form class="form" data-f="lock"><label class="fld"><span>Lock again after leaving the app for</span><select class="input" name="lockAfter">${[[0, "Right away"], [60, "1 minute"], [300, "5 minutes"], [900, "15 minutes"]].map(([k, l]) => `<option value="${k}" ${(cfg.lockAfter ?? 60) === k ? "selected" : ""}>${l}</option>`).join("")}</select></label><div><button class="btn-g btn-s" ${pin || S.getMeta("bio", null) ? "" : "disabled"}>Save</button></div></form></section>
      <section class="sec form"><h2>Backup</h2><p class="mute">The data file has your records. The zip also holds every file in Sources.</p><div style="display:flex;gap:.5rem;flex-wrap:wrap"><button class="btn-g" data-a="backup">Save data file</button><button class="btn-g" data-a="backupzip">Save data and files (.zip)</button><label class="btn-g" style="cursor:pointer">Restore<input type="file" accept=".json,.zip,application/json,application/zip" data-restore hidden></label></div></section>
      ${installEvt ? `<section class="sec"><button class="btn" data-a="install">Install app</button></section>` : ""}
      <section class="sec"><button class="btn-g btn-d" data-a="wipe">Delete data on this device</button><p class="t2" style="margin-top:.5rem">Data already synced stays in Supabase.</p></section>` };
  },
};

function homeBudgets(R, M) {
  const bs = C.budgetStatus(R, M).budgets.slice(0, 3), sv = rows("saving").filter((x) => !C.savingProgress(x).done).slice(0, 2); if (!bs.length && !sv.length) return "";
  return `<section class="sec">${bs.length ? `<div class="sec-h"><h2>Budgets</h2><button class="btn-text mute" data-go="money/budget">All</button></div>${bs.map((b) => `<div style="margin-bottom:1rem"><div style="display:flex;justify-content:space-between"><span>${e(b.cat)}</span><span class="mono mute">${money(b.spent)} / ${money(b.limit)}</span></div><div class="bar-t ${BCOL[b.state]}"><i style="width:${Math.min(100, b.pct).toFixed(1)}%"></i></div></div>`).join("")}` : ""}${sv.length ? `<div class="sec-h" style="margin-top:1rem"><h2>Saving for</h2><button class="btn-text mute" data-go="goals">All</button></div>${sv.map(savingRow).join("")}` : ""}</section>`;
}
function forecastChart(fc) {
  const vals = fc.map((x) => x.cum), max = Math.max(...vals, 0), min = Math.min(...vals, 0), rng = max - min || 1, y = (v) => 8 + (1 - (v - min) / rng) * 124, W = 300;
  const pts = "M" + fc.map((x, i) => `${(i / (fc.length - 1)) * W} ${y(x.cum).toFixed(1)}`).join(" L"), neg = min < 0;
  return `<svg class="chart" viewBox="0 0 ${W} 140" preserveAspectRatio="none" role="img" aria-label="Projected cash over the next days"><line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="var(--border)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/><path d="${pts}" pathLength="1" fill="none" stroke="${neg ? "var(--warn)" : "var(--c2)"}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg><div style="display:flex;justify-content:space-between" class="t2"><span>${dlabel(fc[0].d)}</span><span class="mono ${cls(vals.at(-1))}">${money(vals.at(-1))}</span><span>${dlabel(fc.at(-1).d)}</span></div>`;
}
function payRow(p) {
  const late = p.date < C.today();
  return `<div class="row"><div class="fill tap" data-a="paycheck" data-id="${p.id}" style="cursor:pointer"><p class="t1 trunc">${e(p.name)}${p.exact ? "" : '<span class="pill">estimate</span>'}${late ? '<span class="pill warn">late</span>' : ""}</p><p class="t2">${p.exact ? "" : "around "}${dlabel(p.date)}${p.repeat && p.repeat !== "none" ? ` · ${p.repeat}` : ""}</p></div><div class="r mono">${money(p.amount * (p.rate || 1))}</div><button class="btn btn-s" data-a="confirm" data-id="${p.id}">Got it</button></div>`;
}
function todoRow(t) {
  const T = C.today(), od = !t.done && t.due && t.due < T;
  return `<div class="row"><button class="circ" ${t.done ? "data-on" : ""} ${t.id === lastTick ? "data-new" : ""} data-a="tick" data-id="${t.id}" aria-label="${t.done ? "Mark not done" : "Mark done"}">${t.done ? ic("todo") : ""}</button><div class="fill tap" data-a="todo" data-id="${t.id}" style="cursor:pointer"><p class="t1 trunc" ${t.done ? 'style="text-decoration:line-through;opacity:.6"' : ""}>${e(t.title)}</p><p class="t2 ${od ? "bad" : ""}">${t.due ? dlabel(t.due) : "No date"}${t.repeat && t.repeat !== "none" ? ` · repeats ${t.repeat}` : ""}</p></div></div>`;
}

// ---------- sheets & forms ----------
function toast(m, s = "ok") { if (s) sfx(s); document.querySelector(".toast")?.remove(); const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 2600); }
function sheet({ title, body, submit = "Save", onSubmit, onDelete, delLabel = "Delete" }) {
  closeSheet(true); const sc = document.createElement("div"); sc.className = "scrim"; sc.dataset.sheet = ""; const sh = document.createElement("div"); sh.className = "sheet"; sh.dataset.sheet = ""; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", title);
  sh.innerHTML = `<div class="sheet-h"><h2>${e(title)}</h2><button class="btn-g btn-s" data-close aria-label="Close">${ic("close")}</button></div><form class="form" novalidate><div data-err></div>${body}<div style="display:flex;gap:.5rem">${onSubmit ? `<button class="btn" style="flex:1">${submit}</button>` : ""}${onDelete ? `<button type="button" class="btn-g btn-d" data-del>${delLabel}</button>` : ""}</div></form>`;
  document.body.append(sc, sh); sc.onclick = () => closeSheet(); sh.querySelector("[data-close]").onclick = () => closeSheet();
  const form = sh.querySelector("form"), err = (m) => { sh.querySelector("[data-err]").innerHTML = m ? `<p class="msg bad" role="alert">${e(m)}</p>` : ""; };
  form.onsubmit = async (ev) => { ev.preventDefault(); const r = await onSubmit?.(new FormData(form), form); if (typeof r === "string") { sfx("err"); err(r); } else closeSheet(); };
  if (onDelete) sh.querySelector("[data-del]").onclick = async () => { if (confirm(`${delLabel}?`)) { sfx("del"); await onDelete(); closeSheet(); } };
  sh.addEventListener("change", (ev) => { if (ev.target.name === "cur") sh.querySelectorAll(".ratefld").forEach((x) => (x.hidden = ev.target.value === cfg.base)); });
  sh.querySelector("input:not([type=hidden]),select")?.focus({ preventScroll: true }); return sh;
}
const closeSheet = (now) => { const n = document.querySelectorAll("[data-sheet]"); n.forEach((x) => { x.removeAttribute("data-sheet"); if (now === true) x.remove(); else { x.classList.add("out"); setTimeout(() => x.remove(), 180); } }); if (n.length && now !== true) render(); };
const v = (x) => (x == null ? "" : e(x));
const fld = (label, name, val, o = "") => `<label class="fld"><span>${label}</span><input class="input" name="${name}" value="${v(val)}" ${o}></label>`;
const sel = (label, name, val, opts) => `<label class="fld"><span>${label}</span><select class="input" name="${name}">${opts.map(([k, l]) => `<option value="${e(k)}" ${k === val ? "selected" : ""}>${e(l)}</option>`).join("")}</select></label>`;
const curFld = (d = {}) => `<div class="two"><label class="fld"><span>Currency</span><select class="input" name="cur">${[...new Set([cfg.base, ...CURS])].map((x) => `<option ${x === (d.cur || cfg.base) ? "selected" : ""}>${x}</option>`).join("")}</select></label><label class="fld ratefld" ${(d.cur || cfg.base) === cfg.base ? "hidden" : ""}><span>1 unit = ? ${cfg.base}</span><input class="input" name="rate" type="number" step="any" inputmode="decimal" value="${v(d.rate)}"></label></div>`;
const num = (fd, k) => { const x = parseFloat(String(fd.get(k) ?? "").replace(",", ".")); return Number.isFinite(x) ? x : NaN; };
const cr = (fd) => { const cur = fd.get("cur") || cfg.base; return cur === cfg.base ? { cur } : { cur, rate: num(fd, "rate") }; };
const names = () => [...new Set([...rows("purchase"), ...rows("sale")].map((x) => x.item))].sort();
const datalist = () => `<datalist id="items">${names().map((n) => `<option value="${e(n)}">`).join("")}</datalist>`;
const badCur = (o) => (o.cur && o.cur !== cfg.base && !(o.rate > 0) ? "Enter the exchange rate for this currency." : "");

async function shrink(file) { const img = await createImageBitmap(file); const s = Math.min(1, 900 / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.7); }

function saleSheet(id, fromId) {
  const d = id ? S.get(id) : {}; const buys = rows("purchase"), sales = rows("sale"), stk = C.stock(buys, sales); const pre = fromId ? stk.find((x) => x.id === fromId) : null;
  const opts = [["", "Not linked (no cost counted)"], ...stk.map((s) => [s.id, `${s.left} × ${s.item} (${dlabel(s.date)})`])];
  if (d.purchaseId && !stk.some((s) => s.id === d.purchaseId)) { const p = buys.find((x) => x.id === d.purchaseId); if (p) opts.push([p.id, `${p.item} (${dlabel(p.date)})`]); }
  sheet({ title: id ? "Edit sale" : "New sale", body: datalist() + fld("Item", "item", d.item ?? pre?.item, 'list="items" required autocomplete="off"') + `<div class="two">${fld("Quantity", "qty", d.qty ?? pre?.left ?? 1, 'type="number" step="any" inputmode="decimal"')}${fld("Price each", "unit", d.unit, 'type="number" step="any" inputmode="decimal"')}</div><div class="two">${fld("Fees", "fees", d.fees || "", 'type="number" step="any" inputmode="decimal" placeholder="0"')}${fld("Date", "date", d.date ?? C.today(), 'type="date"')}</div><div class="two">${fld("Buyer", "buyer", d.buyer)}${fld("Platform", "platform", d.platform, 'placeholder="Eldorado, Discord…"')}</div>` + sel("Payment", "status", d.status || "paid", [["paid", "Paid"], ["pending", "Waiting for payment"]]) + sel("Bought as", "purchaseId", d.purchaseId ?? fromId ?? "", opts) + curFld(d) + fld("Note", "note", d.note) + (id ? `<div>${SRC.filesButton(id)}</div>` : ""),
    onSubmit: async (fd) => { const o = { item: fd.get("item").trim(), qty: num(fd, "qty"), unit: num(fd, "unit"), fees: num(fd, "fees") || 0, date: fd.get("date") || C.today(), buyer: fd.get("buyer").trim(), platform: fd.get("platform").trim(), status: fd.get("status"), purchaseId: fd.get("purchaseId") || null, note: fd.get("note").trim(), ...cr(fd) };
      if (!o.item) return "Enter the item name."; if (!(o.qty > 0)) return "Quantity must be more than 0."; if (!(o.unit >= 0)) return "Enter the price."; if (badCur(o)) return badCur(o);
      if (o.purchaseId) { const s = stk.find((x) => x.id === o.purchaseId); const own = id && d.purchaseId === o.purchaseId ? d.qty : 0; const left = (s ? s.left : 0) + own; if (o.qty > left) return `Only ${left} left of that purchase.`; }
      await S.put("sale", o, id); toast(id ? "Sale updated" : "Sale added", id ? "ok" : "cash"); }, onDelete: id ? () => S.remove(id) : null });
}
function buySheet(id) {
  const d = id ? S.get(id) : {}; let photo = d.photo || null;
  const sh = sheet({ title: id ? "Edit purchase" : "New purchase", body: datalist() + fld("Item", "item", d.item, 'list="items" required autocomplete="off"') + `<div class="two">${fld("Quantity", "qty", d.qty ?? 1, 'type="number" step="any" inputmode="decimal"')}${fld("Price each", "unit", d.unit, 'type="number" step="any" inputmode="decimal"')}</div><div class="two">${fld("Fees / shipping", "fees", d.fees || "", 'type="number" step="any" inputmode="decimal" placeholder="0"')}${fld("Date", "date", d.date ?? C.today(), 'type="date"')}</div>` + fld("Bought from", "where", d.where) + curFld(d) + fld("Note", "note", d.note) + (id ? `<div>${SRC.filesButton(id)}</div>` : "") + `<label class="fld"><span>Receipt photo</span><input class="input" type="file" accept="image/*" name="pic" style="padding-top:.5rem"></label><div data-pv>${photo ? `<img class="photo" src="${photo}" alt="Receipt">` : ""}</div>`,
    onSubmit: async (fd) => { const f = fd.get("pic"); if (f && f.size) photo = await shrink(f); const o = { item: fd.get("item").trim(), qty: num(fd, "qty"), unit: num(fd, "unit"), fees: num(fd, "fees") || 0, date: fd.get("date") || C.today(), where: fd.get("where").trim(), note: fd.get("note").trim(), photo, ...cr(fd) };
      if (!o.item) return "Enter the item name."; if (!(o.qty > 0)) return "Quantity must be more than 0."; if (!(o.unit >= 0)) return "Enter the price you paid."; if (badCur(o)) return badCur(o);
      if (id) { const sold = rows("sale").filter((s) => s.purchaseId === id).reduce((a, s) => a + s.qty, 0); if (o.qty < sold) return `You already sold ${sold} from this purchase.`; }
      await S.put("purchase", o, id); toast(id ? "Purchase updated" : "Purchase added"); },
    onDelete: id ? async () => { for (const s of rows("sale").filter((x) => x.purchaseId === id)) await S.patch(s.id, { purchaseId: null }); await S.remove(id); } : null });
}
function todoSheet(id) {
  const d = id ? S.get(id) : {};
  sheet({ title: id ? "Edit task" : "New task", body: fld("Task", "title", d.title, "required") + `<div class="two">${fld("Due", "due", d.due, 'type="date"')}${sel("Repeat", "repeat", d.repeat || "none", [["none", "Never"], ["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"]])}</div>` + fld("Note", "note", d.note),
    onSubmit: async (fd) => { const t = fd.get("title").trim(); if (!t) return "Enter what you need to do."; const rep = fd.get("repeat"); const due = fd.get("due"); if (rep !== "none" && !due) return "Pick a due date for a repeating task."; await S.put("todo", { ...d, title: t, due, repeat: rep, note: fd.get("note").trim(), done: d.done || false }, id); toast("Task saved"); }, onDelete: id ? () => S.remove(id) : null });
}
function paySheet(id) {
  const d = id ? S.get(id) : {};
  sheet({ title: id ? "Edit paycheck" : "New paycheck", body: fld("Name", "name", d.name ?? "Paycheck", "required") + `<div class="two">${fld(d.exact === false ? "Estimated amount" : "Amount", "amount", d.amount, 'type="number" step="any" inputmode="decimal"')}${fld("Date", "date", d.date ?? C.today(), 'type="date"')}</div><label class="chk"><input type="checkbox" name="exact" ${d.exact === false ? "" : "checked"}>I know the exact date</label>` + sel("Repeats", "repeat", d.repeat || "none", [["none", "Once"], ["weekly", "Weekly"], ["biweekly", "Every 2 weeks"], ["monthly", "Monthly"]]) + curFld(d) + (id ? `<div>${SRC.filesButton(id)}</div>` : ""),
    onSubmit: async (fd) => { const o = { ...d, name: fd.get("name").trim(), amount: num(fd, "amount"), date: fd.get("date"), exact: fd.get("exact") === "on", repeat: fd.get("repeat"), status: d.status || "expected", ...cr(fd) }; if (!o.name) return "Enter a name."; if (!(o.amount >= 0)) return "Enter the amount."; if (!o.date) return "Pick a date."; if (badCur(o)) return badCur(o); await S.put("paycheck", o, id); toast("Paycheck saved"); }, onDelete: id ? () => S.remove(id) : null });
}
function confirmSheet(id) {
  const p = S.get(id), T = C.today();
  sheet({ title: "Confirm paycheck", submit: "Mark received", body: `<p class="mute">${e(p.name)}, ${p.exact ? "due" : "expected around"} ${dlabel(p.date)}. Expected ${money(p.amount * (p.rate || 1))}.</p><div class="two">${fld("Amount you got", "got", p.amount, 'type="number" step="any" inputmode="decimal"')}${fld("Date received", "on", p.date <= T ? p.date : T, 'type="date"')}</div>`,
    onSubmit: async (fd) => { const got = num(fd, "got"); if (!(got >= 0)) return "Enter the amount you received."; await S.put("paycheck", { ...p, status: "received", receivedAmount: got, receivedDate: fd.get("on") || T }, id); if (p.repeat && p.repeat !== "none") await S.put("paycheck", { name: p.name, amount: p.amount, date: C.nextDate(p.date, p.repeat), exact: p.exact, repeat: p.repeat, status: "expected", cur: p.cur, rate: p.rate }); toast(got === p.amount ? "Paycheck received" : `Received ${sign(got - p.amount)} vs expected`, "cash"); } });
}
function billSheet(id) {
  const d = id ? S.get(id) : {};
  sheet({ title: id ? "Edit bill" : "New bill", body: fld("Name", "name", d.name, "required") + `<div class="two">${fld("Amount", "amount", d.amount, 'type="number" step="any" inputmode="decimal"')}${fld("Day of month", "day", d.day ?? 1, 'type="number" min="1" max="31"')}</div>` + curFld(d) + (id ? `<div>${SRC.filesButton(id)}</div>` : ""),
    onSubmit: async (fd) => { const o = { name: fd.get("name").trim(), amount: num(fd, "amount"), day: Math.round(num(fd, "day")), ...cr(fd) }; if (!o.name) return "Enter a name."; if (!(o.amount >= 0)) return "Enter the amount."; if (!(o.day >= 1 && o.day <= 31)) return "Day must be 1 to 31."; if (badCur(o)) return badCur(o); await S.put("bill", o, id); toast("Bill saved"); }, onDelete: id ? () => S.remove(id) : null });
}
function goalSheet(id) {
  const d = id ? S.get(id) : {};
  sheet({ title: id ? "Edit goal" : "New goal", body: fld("Name", "title", d.title, 'required placeholder="Earn 1,000 this month"') + `<div class="two">${sel("Measure", "metric", d.metric || "income", [["income", "Income"], ["profit", "Profit"], ["sales", "Number of sales"]])}${fld("Target", "target", d.target, 'type="number" step="any" inputmode="decimal"')}</div>`,
    onSubmit: async (fd) => { const o = { title: fd.get("title").trim(), metric: fd.get("metric"), target: num(fd, "target") }; if (!o.title) return "Enter a name."; if (!(o.target > 0)) return "Target must be more than 0."; await S.put("goal", o, id); toast("Goal saved"); }, onDelete: id ? () => S.remove(id) : null });
}
function quickSheet() {
  const sh = sheet({ title: "Quick add", submit: "Add", body: `<label class="fld"><span>Type it</span><input class="input" name="q" autocomplete="off" autocapitalize="off" placeholder="sold 3 diamond for 12" style="height:3rem"></label><div data-pv class="mute" style="min-height:3.5rem"></div><p class="t2">Examples: <span class="mono">bought 10 sand at 2 each</span> · <span class="mono">sold 2 gem for 30 total</span> · <span class="mono">todo ship order tomorrow</span> · <span class="mono">paycheck 400 on 2026-12-15</span> · <span class="mono">spent 12 on lunch</span></p>`,
    onSubmit: async (fd) => { const p = C.parseQuick(fd.get("q")); if (!p) return "Couldn't read that. Try: sold 3 diamond for 12"; const m = C.monthOf(p.data.date || C.today()), before = p.kind === "expense" ? C.budgetStatus(recs(), m) : null; await S.put(p.kind, p.data); const note = before && budgetNote(before, C.budgetStatus(recs(), m)); toast(note || `${p.kind[0].toUpperCase() + p.kind.slice(1)} added`, note ? "err" : "ok"); } });
  const q = sh.querySelector("[name=q]"), pv = sh.querySelector("[data-pv]");
  q.addEventListener("input", () => { const p = C.parseQuick(q.value); pv.innerHTML = !q.value ? "" : p ? `<b style="color:var(--text)">${p.kind === "sale" ? "Sale" : p.kind === "purchase" ? "Purchase" : p.kind === "todo" ? "Task" : p.kind === "expense" ? "Spending" : "Paycheck"}:</b> ${e(p.data.item || p.data.title || p.data.name)}${p.data.qty ? ` · ${p.data.qty} × ${money(p.data.unit)}` : ""}${p.kind === "paycheck" ? ` · ${money(p.data.amount)} on ${dlabel(p.data.date)}` : ""}${p.kind === "expense" ? ` · ${money(p.data.amount)} · ${e(p.data.cat)}` : ""}${p.data.due ? ` · ${dlabel(p.data.due)}` : ""}` : "Keep typing…"; });
  q.focus();
}

// ---------- security, reminders, files ----------
let hiddenAt = 0, bioOK = false;
const lock = () => L.lockScreen({ S, sfx, logo: LOGO });
document.addEventListener("visibilitychange", () => { if (document.hidden) hiddenAt = Date.now(); else { if (hiddenAt && Date.now() - hiddenAt >= (cfg.lockAfter ?? 60) * 1000) lock(); S.syncNow(); remind(); } });
async function remind(force) {
  if (!cfg.remind || !("Notification" in window) || Notification.permission !== "granted") return;
  const T = C.today(); if (!force && S.getMeta("lastNotify") === T) return;
  const td = rows("todo").filter((t) => !t.done && t.due && t.due <= T).length, pd = rows("paycheck").filter((p) => p.status !== "received" && p.date <= T);
  const fx = F.expiring(0).length, bw = C.budgetStatus(recs(), C.monthOf(T)).budgets.filter((b) => b.state !== "ok");
  const bits = [fx && `${fx} file reminder${fx > 1 ? "s" : ""} due`, bw.length && `${bw[0].cat} budget ${bw[0].state === "over" ? "is over" : `is ${Math.round(bw[0].pct)}% used`}`, td && `${td} task${td > 1 ? "s" : ""} due`, pd.length && `${pd.length} paycheck${pd.length > 1 ? "s" : ""} due: ${pd.map((p) => p.name).join(", ")}`].filter(Boolean); if (!bits.length) return;
  await S.setMeta("lastNotify", T); const reg = await navigator.serviceWorker?.getRegistration(); const o = { body: bits.join(". "), icon: "icon-192.png", tag: "ledger-due" };
  reg ? reg.showNotification("Ledger", o) : new Notification("Ledger", o);
}
function download(name, text, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

// ---------- events ----------
// ---------- crypto ----------
const cxData = () => S.getMeta("cx", { bal: {}, px: {}, vs: "", hist: [], at: 0 });
function cxView() { const cx = cxData(), ws = rows("wallet"); const px = cx.vs === cfg.base.toLowerCase() ? cx.px : {}; return { cx, ws, ...X.totals(ws, cx.bal, px) }; }
function safeRender() { if (!document.querySelector("[data-sheet]") && !document.activeElement?.matches?.("input,select,textarea")) render(); }
async function refreshCrypto(force, maxAge = 60000) {
  const ws = rows("wallet"); if (!ws.length || cxBusy) return; const cx = cxData(); if (!force && Date.now() - (cx.at || 0) < maxAge && cx.vs === cfg.base.toLowerCase()) return;
  cxBusy = true; const bal = { ...cx.bal }; const vs = cfg.base.toLowerCase();
  await Promise.all(ws.map(async (w) => { try { bal[w.id] = { v: await X.fetchBalance(w.asset, w.address), at: Date.now() }; } catch (e) { bal[w.id] = { ...(bal[w.id] || {}), err: e.name === "AbortError" ? "Timed out" : e.message }; } }));
  let px = cx.vs === vs ? cx.px : {}, pxErr = ""; try { px = await X.fetchPrices([...new Set(ws.map((w) => X.ASSETS[w.asset]?.cg).filter(Boolean))], vs); } catch (e) { pxErr = e.message; }
  const t = X.totals(ws, bal, px), hist = (cx.hist || []).filter((h) => h.d !== C.today()); if (t.total > 0) hist.push({ d: C.today(), v: t.total });
  await S.setMeta("cx", { bal, px, vs: Object.keys(px).length ? vs : cx.vs, hist: hist.slice(-90), at: Date.now(), pxErr }); cxBusy = false; safeRender();
}
const coinAmt = (v, a) => `${v >= 1000 ? v.toFixed(2) : v >= 1 ? v.toFixed(4) : v.toFixed(6)} ${a.sym}`.replace(/(\.\d*?)0+ /, "$1 ").replace(/\. /, " ");
const PAL = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)"];
function cryptoHome() {
  const v = cxView(); if (!v.ws.length) return ""; const has = v.items.some((i) => i.value != null);
  return `<section class="sec"><div class="sec-h"><h2>Crypto</h2><button class="btn-text mute" data-go="money/crypto">Wallets</button></div><p class="v" style="font-size:1.75rem;font-weight:600;letter-spacing:-.02em" ${has ? `data-count="${v.total}"` : ""}>${has ? money(v.total) : "Loading…"}</p>${has ? `<p class="t2 ${cls(v.ch)}">${v.ch >= 0 ? "▲" : "▼"} ${Math.abs(v.ch).toFixed(1)}% in 24h</p>` : ""}</section>`;
}
function cryptoPage(seg) {
  const v = cxView(), has = v.items.some((i) => i.value != null), hist = (v.cx.hist || []).map((h) => h.v);
  const by = new Map(); v.items.forEach((i) => i.value != null && by.set(i.a.sym, (by.get(i.a.sym) || 0) + i.value)); const parts = [...by].sort((a, b) => b[1] - a[1]);
  const body = !v.ws.length ? empty("No wallets yet", "Add a public address to watch its balance. Never a seed phrase or private key.") : `
    <div class="fig" style="border-top:0"><p class="l">Total balance</p><p class="v" ${has ? `data-count="${v.total}"` : ""}>${has ? money(v.total) : "Loading…"}</p>${has ? `<p class="d ${cls(v.ch)}">${v.ch >= 0 ? "▲" : "▼"} ${Math.abs(v.ch).toFixed(1)}% in 24h</p>` : ""}${hist.length > 1 ? spark(hist, "var(--c2)") : ""}</div>
    ${parts.length ? `<div class="alloc" aria-hidden="true">${parts.map(([k, x], i) => `<i style="flex:${x};background:${PAL[i % 5]}"></i>`).join("")}</div><div class="legend">${parts.map(([k, x], i) => `<span><b style="background:${PAL[i % 5]}"></b>${k} ${((x / v.total) * 100).toFixed(0)}%</span>`).join("")}</div>` : ""}
    <div class="sec-h" style="margin-top:1.5rem"><h2>Wallets</h2><span class="t2">${v.cx.at ? `Updated ${new Date(v.cx.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}</span></div>
    ${v.items.map((i) => `<div class="row tap" data-a="wallet" data-id="${i.w.id}"><div class="fill"><p class="t1 trunc">${e(i.w.label || i.a.name)}</p><p class="t2 trunc">${e(i.a.name)} · <span class="mono">${e(X.short(i.w.address))}</span></p>${i.err ? `<p class="t2 warn">${i.v != null ? "Couldn't refresh, showing last balance" : "Couldn't load: " + e(i.err)}</p>` : ""}</div><div class="r">${i.v != null ? `<p class="mono">${i.value != null ? money(i.value) : "…"}</p><p class="t2 mono">${coinAmt(i.v, i.a)}</p>` : `<p class="t2 ${cxBusy ? "pulse" : ""}">${cxBusy ? "Loading" : "—"}</p>`}</div></div>`).join("")}
    ${v.cx.pxErr && !has ? `<p class="msg bad" style="margin-top:1rem">Couldn't get prices (${e(v.cx.pxErr)}). Balances still show in coins.</p>` : ""}
    <div style="margin-top:1rem"><button class="btn-g" data-a="cx">${ic("refresh")}Refresh</button></div>`;
  return { title: "Crypto", sub: "Watch-only. Balances refresh every time you open this page.", fab: ["wallet", "Wallet"], body: seg + body };
}
function walletSheet(id) {
  const d = id ? S.get(id) : {};
  sheet({ title: id ? "Edit wallet" : "Add wallet", body: sel("Coin", "asset", d.asset || "BTC", X.assetKeys().map((k) => [k, X.ASSETS[k].name])) + fld("Address", "address", d.address, 'required autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="Paste the public address"') + fld("Label", "label", d.label, 'placeholder="Cold wallet"') + `<p class="t2">Watch-only. This only reads the public balance. Never enter a seed phrase or private key.</p>`,
    onSubmit: async (fd) => { const asset = fd.get("asset"), address = fd.get("address").trim(); const bad = X.validate(asset, address); if (bad) return bad; if (rows("wallet").some((w) => w.id !== id && w.asset === asset && w.address.toLowerCase() === address.toLowerCase())) return "You already watch this address."; await S.put("wallet", { asset, address, label: fd.get("label").trim() }, id); toast("Wallet saved"); refreshCrypto(true); }, onDelete: id ? () => S.remove(id) : null, delLabel: "Remove wallet" });
}

// ---------- budgets, spending and savings goals ----------
let budgetMonth = C.monthOf(C.today());
const BCOL = { ok: "", warn: "warn", over: "over" };
function budgetPage(seg) {
  const R = recs(), M = budgetMonth, st = C.budgetStatus(R, M), cur = M === C.monthOf(C.today()), all = st.budgets.find((b) => b.cat.toLowerCase() === "all");
  const nav = `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:.5rem"><button class="btn-g btn-s" data-a="bm" data-n="-1" aria-label="Previous month">${ic("chevL")}</button><b>${mname(M)}</b><button class="btn-g btn-s" data-a="bm" data-n="1" aria-label="Next month" ${cur ? "disabled" : ""}>${ic("chevR")}</button></div>`;
  const top = st.loose[0] || [...C.spendTotals(st.list)].sort((a, b) => b[1] - a[1])[0];
  const figs = `<div class="figs"><div class="fig"><p class="l">Spent in ${mname(M).split(" ")[0]}</p><p class="v" data-count="${st.total}">${money(st.total)}</p><p class="d mute">${st.list.length} item${st.list.length === 1 ? "" : "s"}</p></div>
    <div class="fig">${all ? `<p class="l">Left of your ${money(all.limit)} budget</p><p class="v ${all.left < 0 ? "bad" : ""}" data-count="${all.left}">${money(all.left)}</p>${cur && all.left > 0 ? `<p class="d mute">About ${money(all.perDay)} a day</p>` : ""}` : `<p class="l">Biggest category</p><p class="v">${top ? e(top[0]) : "None"}</p>${top ? `<p class="d mute">${money(top[1])}</p>` : ""}`}</div></div>`;
  const bud = st.budgets.map((b) => `<div class="row tap bud" data-a="budget" data-id="${b.id}" style="display:block"><div style="display:flex;justify-content:space-between;gap:1rem"><span class="t1">${e(b.cat)}${b.state === "over" ? '<span class="pill warn">Over</span>' : b.state === "warn" ? '<span class="pill warn">Watch it</span>' : ""}</span><span class="mono mute">${money(b.spent)} / ${money(b.limit)}</span></div>
    <div class="bar-t ${BCOL[b.state]}"><i style="width:${Math.min(100, b.pct).toFixed(1)}%"></i>${cur ? `<u style="left:${b.pace.toFixed(1)}%" title="Where you'd be at an even pace"></u>` : ""}</div>
    <p class="t2" style="margin-top:.375rem">${b.left < 0 ? `Over by ${money(-b.left)}` : `${money(b.left)} left`}${cur && b.left > 0 ? ` · about ${money(b.perDay)} a day` : ""}${cur && b.state !== "over" && b.projected > b.limit * 1.05 ? ` · on pace for ${money(b.projected)}` : ""}</p></div>`).join("");
  const loose = st.loose.length ? `<section class="sec"><h2>Without a budget</h2>${st.loose.map(([k, v]) => `<div class="row"><div class="fill t1">${e(k)}</div><div class="mono">${money(v)}</div><button class="btn-g btn-s" data-a="budget" data-cat="${e(k)}">Set budget</button></div>`).join("")}</section>` : "";
  const list = st.list.slice(0, 30), kindA = { expense: "expense", purchase: "purchase", bill: "bill" };
  const hist = list.length ? `<section class="sec"><h2>Spending</h2>${list.map((x) => `<div class="row tap" data-a="${kindA[x.kind]}" data-id="${x.id}"><div class="fill"><p class="t1 trunc">${e(x.label)}</p><p class="t2">${e(x.cat)} · ${x.kind === "bill" ? "monthly bill" : dlabel(x.date)}</p></div><div class="r mono">${money(x.v)}</div></div>`).join("")}${st.list.length > 30 ? `<p class="t2" style="margin-top:.5rem">Showing the latest 30 of ${st.list.length}.</p>` : ""}</section>` : "";
  return { title: "Budgets", sub: "Spending entries, purchases and monthly bills count towards these.", fab: ["expense", "Spent"], body: seg + nav + figs + `<section class="sec"><div class="sec-h"><h2>Limits</h2><button class="btn-g btn-s" data-a="budget">${ic("plus")}Budget</button></div>${bud || `<p class="mute">No budgets yet. Set a monthly limit for a category like Food, or one overall limit with the name All.</p>`}</section>` + loose + hist };
}
function savingRow(x) {
  const p = C.savingProgress(x);
  return `<div class="row tap" data-a="saving" data-id="${x.id}" style="display:block"><div style="display:flex;justify-content:space-between;gap:1rem"><span class="t1">${e(x.title)}${p.done ? '<span class="pill">Reached</span>' : p.onTrack === false ? '<span class="pill warn">Behind</span>' : p.onTrack ? '<span class="pill">On track</span>' : ""}</span><span class="mono mute">${money(p.saved)} / ${money(x.target)}</span></div><div class="bar-t ${p.done ? "" : p.onTrack === false ? "warn" : ""}"><i style="width:${p.pct.toFixed(1)}%"></i></div>${x.deadline && !p.done ? `<p class="t2" style="margin-top:.375rem">${p.daysLeft < 0 ? `Deadline passed ${-p.daysLeft} days ago` : `By ${dlabel(x.deadline)}`} · save ${money(p.perMonth)} a month to make it</p>` : ""}</div>`;
}
const catOptions = () => [...new Set([...C.CATS, ...rows("expense").map((x) => x.cat), ...rows("budget").map((b) => b.cat)].filter((x) => x && x.toLowerCase() !== "all"))];
function budgetNote(before, after) {
  for (const b of after.budgets) { const o = before.budgets.find((x) => x.id === b.id); if (!o) continue; if (b.state === "over" && o.state !== "over") return `${b.cat} budget is now over by ${money(-b.left)}`; if (b.state === "warn" && o.state === "ok") return `${b.cat} budget is ${Math.round(b.pct)}% used`; }
  return "";
}
function expenseSheet(id) {
  const d = id ? S.get(id) : {}, cats = catOptions();
  sheet({ title: id ? "Edit spending" : "New spending", body: fld("What", "title", d.title, 'required autocomplete="off" placeholder="Lunch"') + `<div class="two">${fld("Amount", "amount", d.amount, 'type="number" step="any" inputmode="decimal"')}${fld("Date", "date", d.date ?? C.today(), 'type="date"')}</div><div class="two">${sel("Category", "cat", d.cat || "Other", cats.map((c) => [c, c]))}${fld("Or new category", "newc", "", 'placeholder="Name"')}</div>` + curFld(d) + fld("Note", "note", d.note) + (id ? `<div>${SRC.filesButton(id)}</div>` : ""),
    onSubmit: async (fd) => { const nc = fd.get("newc").trim(); const o = { title: fd.get("title").trim(), amount: num(fd, "amount"), date: fd.get("date") || C.today(), cat: nc ? nc[0].toUpperCase() + nc.slice(1) : fd.get("cat"), note: fd.get("note").trim(), ...cr(fd) };
      if (!o.title) return "Enter what you spent on."; if (!(o.amount > 0)) return "Enter the amount."; if (badCur(o)) return badCur(o);
      const m = C.monthOf(o.date), before = C.budgetStatus(recs(), m); await S.put("expense", o, id); const note = budgetNote(before, C.budgetStatus(recs(), m)); toast(note || (id ? "Spending updated" : "Spending added"), note ? "err" : "ok"); }, onDelete: id ? () => S.remove(id) : null });
}
function budgetSheet(id, cat) {
  const d = id ? S.get(id) : { cat: cat || "" }, cats = [...catOptions(), "All"];
  sheet({ title: id ? "Edit budget" : "New budget", body: `<datalist id="bcats">${cats.map((c) => `<option value="${e(c)}">`).join("")}</datalist>` + fld("Category", "cat", d.cat, 'list="bcats" required autocomplete="off" placeholder="Food, or All for everything"') + `<div class="two">${fld("Monthly limit", "limit", d.limit, 'type="number" step="any" inputmode="decimal"')}${fld("Warn me at (%)", "alert", d.alert ?? 80, 'type="number" min="1" max="100"')}</div><p class="t2">The name All is a limit for everything you spend in a month. Purchases count as Stock and bills as Bills.</p>`,
    onSubmit: async (fd) => { const c = fd.get("cat").trim(), o = { cat: c, limit: num(fd, "limit"), alert: Math.min(100, Math.max(1, Math.round(num(fd, "alert")) || 80)) }; if (!c) return "Enter a category."; if (!(o.limit > 0)) return "The limit must be more than 0.";
      if (rows("budget").some((b) => b.id !== id && b.cat.toLowerCase() === c.toLowerCase())) return "You already have a budget for that category."; await S.put("budget", o, id); toast("Budget saved"); }, onDelete: id ? () => S.remove(id) : null });
}
function savingSheet(id) {
  const d = id ? S.get(id) : {};
  sheet({ title: id ? "Edit savings goal" : "New savings goal", body: fld("Saving for", "title", d.title, 'required placeholder="New laptop"') + `<div class="two">${fld("Target", "target", d.target, 'type="number" step="any" inputmode="decimal"')}${fld("Deadline (optional)", "deadline", d.deadline, 'type="date"')}</div>` + (id ? "" : fld("Already saved", "have", "", 'type="number" step="any" inputmode="decimal" placeholder="0"')),
    onSubmit: async (fd) => { const o = { ...d, title: fd.get("title").trim(), target: num(fd, "target"), deadline: fd.get("deadline") || "" }; if (!o.title) return "Enter what you are saving for."; if (!(o.target > 0)) return "Target must be more than 0.";
      if (o.deadline && o.deadline < C.today() && !id) return "Pick a deadline in the future."; if (!id) { o.start = C.today(); const have = num(fd, "have"); o.log = have > 0 ? [{ d: C.today(), amt: have }] : []; } await S.put("saving", o, id); toast("Goal saved"); }, onDelete: id ? () => S.remove(id) : null, delLabel: "Delete goal" });
}
function savingDetail(id) {
  const g = S.get(id), p = C.savingProgress(g);
  const sh = sheet({ title: g.title, submit: "Save", body: `<div><p class="mono" style="font-size:1.5rem;font-weight:600">${money(p.saved)} <span class="mute" style="font-size:.9375rem">of ${money(g.target)}</span></p><div class="bar-t"><i style="width:${p.pct.toFixed(1)}%"></i></div><p class="t2" style="margin-top:.375rem">${p.done ? "Goal reached." : `${money(p.left)} to go`}${g.deadline && !p.done ? ` · by ${dlabel(g.deadline)} · ${money(p.perMonth)} a month` : ""}</p></div>
    <div class="two">${sel("Move", "dir", "in", [["in", "Put in"], ["out", "Take out"]])}${fld("Amount", "amt", "", 'type="number" step="any" inputmode="decimal"')}</div>
    ${(g.log || []).length ? `<div><p class="t2" style="margin-bottom:.25rem">History</p>${[...g.log].reverse().slice(0, 8).map((x) => `<div class="row" style="padding:.5rem 0"><span class="fill t2">${dlabel(x.d)}</span><span class="mono ${x.amt < 0 ? "bad" : "ok"}">${x.amt < 0 ? "−" : "+"}${money(Math.abs(x.amt))}</span></div>`).join("")}</div>` : ""}
    <div><button type="button" class="btn-g btn-s" data-sa="edit">${ic("pen")}Edit goal</button></div>`,
    onSubmit: async (fd) => { const a = num(fd, "amt"); if (!fd.get("amt")) return; if (!(a > 0)) return "Enter an amount."; const amt = fd.get("dir") === "out" ? -a : a; if (p.saved + amt < 0) return `You only have ${money(p.saved)} saved.`; await S.put("saving", { ...g, log: [...(g.log || []), { d: C.today(), amt }] }, id); const np = C.savingProgress({ ...g, log: [...(g.log || []), { d: C.today(), amt }] }); toast(np.done && !p.done ? "Goal reached!" : amt > 0 ? `${money(amt)} put aside` : `${money(-amt)} taken out`, np.done && !p.done ? "cash" : "ok"); }, onDelete: () => S.remove(id), delLabel: "Delete goal" });
  sh.querySelector("[data-sa=edit]").onclick = () => savingSheet(id); document.activeElement?.blur?.();
}

const A = {
  quick: quickSheet, expense: (el) => expenseSheet(el.dataset.id), budget: (el) => budgetSheet(el.dataset.id, el.dataset.cat), saving: (el) => (el.dataset.id ? savingDetail(el.dataset.id) : savingSheet()), bm(el) { budgetMonth = C.shiftMonth(budgetMonth, +el.dataset.n); render(); }, wallet: (el) => walletSheet(el.dataset.id), async cx() { await refreshCrypto(true); toast("Balances updated", "ok"); }, sale: (el) => saleSheet(el.dataset.id, el.dataset.from), purchase: (el) => buySheet(el.dataset.id), todo: (el) => todoSheet(el.dataset.id), paycheck: (el) => paySheet(el.dataset.id), bill: (el) => billSheet(el.dataset.id), goal: (el) => goalSheet(el.dataset.id), confirm: (el) => confirmSheet(el.dataset.id),
  async tick(el) { const t = S.get(el.dataset.id); lastTick = el.dataset.id; sfx(t.done ? "tap" : "check"); if (!t.done) { await S.put("todo", { ...t, done: true, doneAt: new Date().toISOString() }, el.dataset.id); if (t.repeat && t.repeat !== "none" && t.due) await S.put("todo", { title: t.title, due: C.nextDate(t.due, t.repeat), repeat: t.repeat, note: t.note, done: false }); toast(t.repeat !== "none" ? "Done. Next one added" : "Done", null); } else await S.put("todo", { ...t, done: false, doneAt: null }, el.dataset.id); },
  rm(el) { reportMonth = C.shiftMonth(reportMonth, +el.dataset.n); render(); },
  csv(el) { const m = el.dataset.m; download(`ledger-${m || "all"}.csv`, C.csv(recs(), m), "text/csv"); },
  async share() { const s = C.summary(recs(), reportMonth); const t = `Ledger ${mname(reportMonth)}\nIncome ${money(s.income)} (sales ${money(s.salesIncome)}, paychecks ${money(s.payIncome)})\nProfit ${money(s.profit)}\nSpent ${money(s.spent)}\n${s.count} sales`; try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast("Copied"); } } catch { /* cancelled */ } },
  async backup() { download(`ledger-backup-${C.today()}.json`, await S.exportAll(), "application/json"); },
  async notify() { if (cfg.remind) { await S.saveSettings({ remind: false }); return toast("Reminders off"); } if (!("Notification" in window)) return toast("This browser can't show notifications."); const p = await Notification.requestPermission(); if (p !== "granted") return toast("Notifications are blocked for this app."); await S.saveSettings({ remind: true }); toast("Reminders on"); remind(true); },
  pin() { const has = S.getMeta("pin", null); sheet({ title: "PIN", submit: "Save PIN", body: `<label class="fld"><span>New PIN (4 to 8 digits)</span><input class="input" name="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label>`, onSubmit: async (fd) => { const p = fd.get("pin"); if (!/^\d{4,8}$/.test(p)) return "Use 4 to 8 digits."; const salt = crypto.randomUUID(); await S.setMeta("pin", { salt, hash: await L.sha(salt + p), len: p.length }); toast("PIN set"); render(); }, onDelete: has ? async () => { await S.delMeta("pin"); await L.removeBio(S); render(); } : null, delLabel: "Remove PIN and fingerprint" }); },
  async bio() {
    if (S.getMeta("bio", null)) { await L.removeBio(S); toast("Fingerprint unlock off", null); return render(); }
    try { await L.enrollBio(S); toast("Fingerprint unlock on", "ok"); } catch (x) { toast(x?.name === "NotAllowedError" ? "Cancelled. Check that this phone has a fingerprint or screen lock set up." : x.message || "Couldn't set up fingerprint.", "err"); }
    render();
  },
  async backupzip(el) { el.disabled = true; const t = el.textContent; try { const z = await F.backupZip(await S.exportAll(), (i, n) => (el.textContent = `Packing ${i} of ${n}…`)); F.save(z, `ledger-backup-${C.today()}.zip`); toast("Backup saved", "ok"); } catch (x) { toast(x.message, "err"); } el.textContent = t; el.disabled = false; },
  async wipe() { if (confirm("Delete all data on this device? Synced data stays in Supabase.") && confirm("Really delete?")) { await S.wipeLocal(); toast("Deleted"); } },
  async install() { installEvt?.prompt(); installEvt = null; render(); },
};
document.addEventListener("click", (ev) => {
  if (ev.target.closest("button,.tap,.sfile,label.btn-g") && !ev.target.closest(".bar")) sfx("tap");
  const t = ev.target.closest("[data-go],[data-a]"); if (!t) return;
  if (t.dataset.go) { ev.preventDefault(); go(t.dataset.go); window.scrollTo(0, 0); return; }
  if (t.closest("[data-sheet]") && !["quick"].includes(t.dataset.a)) return; A[t.dataset.a]?.(t);
});
document.addEventListener("input", (ev) => { if (ev.target.matches("[data-search]")) { const q = ev.target.value.trim().toLowerCase(); document.querySelectorAll("#main [data-q]").forEach((r) => (r.hidden = q && !r.dataset.q.includes(q))); } });
document.addEventListener("change", async (ev) => { if (ev.target.matches("[data-restore]")) { const f = ev.target.files[0]; if (!f) return; try { if (/\.zip$/i.test(f.name)) { const r = await F.restoreZip(f, S.importAll); toast(`Restored ${r.records} records and ${r.files} files`, "ok"); } else toast(`Restored ${await S.importAll(await f.text())} records`); } catch (x) { toast(x.message, "err"); } ev.target.value = ""; } });
document.addEventListener("submit", async (ev) => {
  const f = ev.target.dataset.f; if (!f) return; ev.preventDefault(); const fd = new FormData(ev.target);
  if (f === "prefs") { await S.saveSettings({ base: fd.get("base"), theme: fd.get("theme"), staleDays: Math.max(1, +fd.get("staleDays") || 30), balance: +fd.get("balance") || 0, sound: fd.get("sound") === "on", vol: +fd.get("vol") }); return toast("Saved"); }
  if (f === "lock") { await S.saveSettings({ lockAfter: +fd.get("lockAfter") }); return toast("Saved"); }
  if (f === "sb") { const how = ev.submitter?.value; await S.setMeta("sb_url", (fd.get("url") || "").trim()); await S.setMeta("sb_key", (fd.get("key") || "").trim());
    try { if (how === "in") await S.signIn(fd.get("email"), fd.get("pw")); else if (how === "up") toast((await S.signUp(fd.get("email"), fd.get("pw"))) === "confirm" ? "Check your email to confirm, then sign in." : "Account created"); else if (how === "out") await S.signOut(); else if (how === "sync") await S.syncNow(); } catch (x) { toast(x.message); } render(); }
});
addEventListener("hashchange", () => { navFlag = true; lastTick = null; if (route().page === "quick") { history.replaceState(null, "", "#/home"); render(); quickSheet(); } else render(); });
addEventListener("keydown", (ev) => { if (ev.key === "Escape") closeSheet(); });
addEventListener("beforeinstallprompt", (ev) => { ev.preventDefault(); installEvt = ev; });
addEventListener("appinstalled", () => { installEvt = null; });

(async () => {
  await S.init(); cfg = S.settings(); bioOK = await L.bioSupported(); lock();
  SRC.init({ e, ic, sheet, toast, fld, rows, render, closeSheet, dlabel, go, today: C.today, addDays: C.addDays, sfx });
  bar = mountBar(BAR.map(([k, l, i]) => [k, l, ic(i)]), (k) => { go(k); window.scrollTo(0, 0); }); S.onChange(() => { if (!document.querySelector("[data-sheet]") && !document.activeElement?.matches?.("input,select,textarea")) render(); });
  if (S.session()) { S.syncNow(); setInterval(S.syncNow, 90000); }
  render(); remind(); setInterval(remind, 300000);
  if (route().page === "quick") { history.replaceState(null, "", "#/home"); quickSheet(); }
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
