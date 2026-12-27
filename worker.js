// Jilted's small helper on Cloudflare. It serves the site from /docs, and answers one question: how long has a wallet held the coin?
// It only reads public Solana data. It holds no keys and can't move anything.
import { COIN } from './docs/config.js';
const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/, memo = new Map(), hits = new Map();
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
async function rpc(env, method, params) { const r = await fetch(env.RPC_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }); const j = await r.json(); if (j.error) throw new Error(j.error.message); return j.result }
function busy(ip) { const slot = Math.floor(Date.now() / 6e4), k = ip + slot, n = (hits.get(k) || 0) + 1; if (hits.size > 5000) hits.clear(); hits.set(k, n); return n > 12 }
async function stay(env, a, mint = COIN.address) {
  const old = memo.get(a); if (old && Date.now() - old.at < 6e4) return old.v;
  const acc = (await rpc(env, 'getTokenAccountsByOwner', [a, { mint }, { encoding: 'jsonParsed' }])).value || [], have = acc.map(x => ({ k: x.pubkey, n: +x.account.data.parsed.info.tokenAmount.uiAmountString || 0 })).filter(x => x.n > 0).sort((x, y) => y.n - x.n);
  let since = 0; if (have.length) { let before; for (let p = 0; p < 3; p++) { const s = await rpc(env, 'getSignaturesForAddress', [have[0].k, { limit: 1000, ...(before ? { before } : {}) }]); if (!s.length) break; const l = s[s.length - 1]; since = (l.blockTime || 0) * 1000 || since; before = l.signature; if (s.length < 1000) break } }
  const v = { coins: have.reduce((s, x) => s + x.n, 0), since }; if (memo.size > 3000) memo.clear(); memo.set(a, { at: Date.now(), v }); return v
}
export default { async fetch(req, env) {
  const u = new URL(req.url); if (u.pathname !== '/api/stay') return env.ASSETS.fetch(req);
  const ready = B58.test(COIN.address) && !!env.RPC_URL, a = u.searchParams.get('a'); if (a === null) return json({ ready }); if (!ready) return json({ error: 'Not switched on yet.' }, 503); if (!B58.test(a)) return json({ error: 'That doesn’t look like a Solana address.' }, 400); if (busy(req.headers.get('cf-connecting-ip') || '')) return json({ error: 'That’s a lot of looking. Try again in a minute.' }, 429);
  try { return json(await stay(env, a)) } catch { return json({ error: 'Solana isn’t answering. Try again in a minute.' }, 503) }
} };
