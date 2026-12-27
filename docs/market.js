import { rnd, clamp } from './kit.js';
// a practice coin: one pool, made-up traders, and 0.95% of every trade kept as creator fees
export const short = n => n >= 1e6 ? (n / 1e6).toFixed(n < 1e7 ? 2 : 1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : Math.round(n) + '', sol = n => (n < .1 ? n.toFixed(3) : n < 10 ? n.toFixed(2) : n.toFixed(1)).replace(/\.?0+$/, '') + ' SOL';
export const NAMES = ['Gravy Dave', 'Big Linda', 'Token Mom', 'Paper Pete', 'Soupcan', 'Sir Dips', 'Nana Kay', 'Two Phones', 'Cold Pizza', 'Dusty', 'Ladder Guy', 'Moth', 'Bagel', 'Uncle Lou', 'Wet Sock', 'Fern', 'Chad Jr', 'Miss Clicks', 'Turnip', 'Rent Money'];
export class Market { constructor(seed, speed) { this.r = rnd(seed); this.S = 110; this.K = 1.8e8; this.pot = .7; this.speed = speed; this.me = { sol: 10, coins: 0, held: 0 }; this.next = 1; this.t = 0; this.fee = 0; const r = this.r; this.all = NAMES.map(name => ({ name, coins: (.6 + r() * r() * 9) * 1e6, held: 20 + r() * 900 })); this.line = Array.from({ length: 60 }, () => this.price()) }
  price() { return this.S / this.K }
  buy(s) { const f = s * .0125; this.pot += s * .0095; const n = s - f, k = this.K * n / (this.S + n); this.S += n; this.K -= k; return k }
  worth(k) { return this.S * k / (this.K + k) * .9875 }
  sell(k) { const g = this.S * k / (this.K + k); this.S -= g; this.K += k; this.pot += g * .0095; return g * .9875 }
  forSol(s) { const g = Math.min(s / .9875, this.S * .5); return this.K * g / (this.S - g) }
  // creator fees buy behind a dump and the coins go in a box
  behind(max = 1e9) { const s = Math.min(this.pot * .8, max); if (s < .005) return { s: 0, k: 0 }; this.pot -= s; const n = s * .9875, k = this.K * n / (this.S + n); this.S += n; this.K -= k; return { s, k } }
  pick(min = 0) { const a = this.all.filter(h => h.coins > min); return a.length ? a[this.r() * a.length | 0] : this.all[0] }
  tick(dt, quiet) { const m = dt * this.speed; this.t += dt; for (const h of this.all) if (h.coins) h.held += m; if (this.me.coins) this.me.held += m; this.next -= dt; if (this.next > 0) return null; this.next = .5 + this.r() * 1.5; const pull = clamp((120 - this.S) / 50, -.4, .4), up = this.r() < .52 + pull, s = .03 + this.r() ** 2 * .42; const h = this.all[this.r() * this.all.length | 0]; if (up || quiet) h.coins += this.buy(s); else { const k = Math.min(h.coins * .5, this.forSol(s)); h.coins -= k; this.sell(k) } this.line.push(this.price()); if (this.line.length > 90) this.line.shift(); return { up, s } }
  // somebody sells everything they can, up to s SOL
  dump(s, who) { const h = who || this.pick(4e5), k = this.forSol(s); h.coins = Math.max(0, h.coins - k); h.held = 0; const g = this.sell(k); if (!h.coins) h.coins = this.r() * 3e5; this.line.push(this.price()); return { name: h.name, sol: g, coins: k } } }
export const ago = m => m < 60 ? Math.max(1, Math.round(m)) + ' min' : m < 2880 ? (m / 60).toFixed(m < 600 ? 1 : 0).replace('.0', '') + ' hours' : Math.round(m / 1440) + ' days';
