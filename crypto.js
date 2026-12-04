// Watch-only balances from public APIs. Needs only an address, never a key or seed phrase.
const B58 = "[1-9A-HJ-NP-Za-km-z]";
const EVM = /^0x[0-9a-fA-F]{40}$/;
const ERC = (a, dec, sym, cg) => ({ contract: a, dec, sym, cg });
export const ASSETS = {
  BTC: { name: "Bitcoin", sym: "BTC", cg: "bitcoin", dec: 8, kind: "mempool", api: ["https://blockstream.info/api", "https://mempool.space/api"], test: new RegExp(`^(bc1[a-z0-9]{25,87}|[13]${B58}{25,34})$`) },
  ETH: { name: "Ethereum", sym: "ETH", cg: "ethereum", dec: 18, kind: "evm", rpc: ["https://ethereum-rpc.publicnode.com", "https://eth.llamarpc.com"], test: EVM },
  BSC: { name: "BNB Chain", sym: "BNB", cg: "binancecoin", dec: 18, kind: "evm", rpc: ["https://bsc-rpc.publicnode.com", "https://bsc-dataseed.binance.org"], test: EVM },
  LTC: { name: "Litecoin", sym: "LTC", cg: "litecoin", dec: 8, kind: "mempool", api: ["https://litecoinspace.org/api"], test: new RegExp(`^(ltc1[a-z0-9]{25,87}|[LM3]${B58}{25,34})$`) },
  SOL: { name: "Solana", sym: "SOL", cg: "solana", dec: 9, kind: "sol", rpc: ["https://solana-rpc.publicnode.com", "https://api.mainnet-beta.solana.com"], test: new RegExp(`^${B58}{32,44}$`) },
  TRX: { name: "Tron", sym: "TRX", cg: "tron", dec: 6, kind: "trx", test: new RegExp(`^T${B58}{33}$`) },
  "USDT-ETH": { name: "USDT on Ethereum", sym: "USDT", cg: "tether", chain: "ETH", token: "0xdAC17F958D2ee523a2206206994597C13D831ec7", dec: 6, kind: "erc20" },
  "USDC-ETH": { name: "USDC on Ethereum", sym: "USDC", cg: "usd-coin", chain: "ETH", token: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", dec: 6, kind: "erc20" },
  "USDT-BSC": { name: "USDT on BNB Chain", sym: "USDT", cg: "tether", chain: "BSC", token: "0x55d398326f99059fF775485246999027B3197955", dec: 18, kind: "erc20" },
  "USDT-TRX": { name: "USDT on Tron", sym: "USDT", cg: "tether", chain: "TRX", token: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", dec: 6, kind: "trc20" },
};
export const assetKeys = () => Object.keys(ASSETS);
const base = (a) => (a.chain ? { ...ASSETS[a.chain], ...a } : a);

export function validate(key, addr) {
  const a = ASSETS[key]; if (!a) return "Pick a coin.";
  addr = (addr || "").trim(); if (!addr) return "Paste the wallet address.";
  if (/\s/.test(addr)) return /^(\S+\s+){11,}\S+$/.test(addr) ? "That looks like a seed phrase. Never enter that anywhere. Use the public address only." : "An address has no spaces.";
  const t = base(a).test; if (t && !t.test(addr)) return `That doesn't look like a ${a.chain ? ASSETS[a.chain].name : a.name} address.`;
  return "";
}
export const short = (a) => (a.length > 14 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);

async function http(url, opt = {}) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 10000);
  try { const r = await fetch(url, { ...opt, signal: c.signal }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.json(); } finally { clearTimeout(t); }
}
const rpc = (url, method, params) => http(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }).then((j) => { if (j.error) throw new Error(j.error.message || "RPC error"); return j.result; });
async function first(urls, fn) { let err; for (const u of urls) { try { return await fn(u); } catch (e) { err = e; } } throw err || new Error("No server answered"); }
const fromBase = (big, dec) => { const s = big.toString().padStart(dec + 1, "0"); return Number(`${s.slice(0, -dec) || "0"}.${s.slice(-dec)}`); };

export async function fetchBalance(key, address) {
  const a = ASSETS[key]; address = address.trim(); const k = a.kind;
  if (k === "mempool") return first(a.api, async (u) => { const j = await http(`${u}/address/${address}`); const f = (s) => (s.funded_txo_sum || 0) - (s.spent_txo_sum || 0); return (f(j.chain_stats) + f(j.mempool_stats || {})) / 10 ** a.dec; });
  if (k === "evm") return first(a.rpc, async (u) => fromBase(BigInt(await rpc(u, "eth_getBalance", [address, "latest"])), a.dec));
  if (k === "sol") return first(a.rpc, async (u) => (await rpc(u, "getBalance", [address])).value / 1e9);
  if (k === "trx") { const j = await http(`https://api.trongrid.io/v1/accounts/${address}`); return (j.data?.[0]?.balance || 0) / 1e6; }
  if (k === "trc20") { const j = await http(`https://api.trongrid.io/v1/accounts/${address}`); const hit = (j.data?.[0]?.trc20 || []).find((o) => o[a.token] != null); return hit ? Number(hit[a.token]) / 10 ** a.dec : 0; }
  if (k === "erc20") { const ch = ASSETS[a.chain]; const data = "0x70a08231" + address.toLowerCase().replace("0x", "").padStart(64, "0"); return first(ch.rpc, async (u) => fromBase(BigInt(await rpc(u, "eth_call", [{ to: a.token, data }, "latest"])), a.dec)); }
  throw new Error("Unsupported coin");
}

/** ids = CoinGecko ids, vs = lowercase currency code. Returns { id: { p, ch } } */
export async function fetchPrices(ids, vs) {
  const j = await http(`https://api.coingecko.com/api/v3/simple/price?ids=${ids.join(",")}&vs_currencies=${vs}&include_24hr_change=true`);
  const out = {}; for (const id of ids) if (j[id] && j[id][vs] != null) out[id] = { p: j[id][vs], ch: j[id][`${vs}_24h_change`] ?? 0 };
  if (!Object.keys(out).length) throw new Error("No prices returned");
  return out;
}

/** wallets: [{id,asset}], bal: {id:{v}}, px: {cg:{p,ch}} */
export function totals(wallets, bal, px) {
  let total = 0, prev = 0; const items = wallets.map((w) => { const a = ASSETS[w.asset]; const v = bal[w.id]?.v; const p = px[a?.cg]; const value = v != null && p ? v * p.p : null; if (value != null) { total += value; prev += value / (1 + (p.ch || 0) / 100); } return { w, a, v, value, err: bal[w.id]?.err, at: bal[w.id]?.at }; });
  return { items, total, ch: prev > 0 ? ((total - prev) / prev) * 100 : 0 };
}
