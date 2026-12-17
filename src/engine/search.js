import { Position, VALUE, CENTER, typeOf, colorOf } from "./position.js";
import { cells } from "../core/board.js";

export const INF = 100000;
export const MATE = 30000;

const CEN = cells.map((q) => {
  const dc = Math.abs(q.c - 5),
    dy = Math.abs(q.y);
  return 6 - (dc + Math.max(0, (dy - dc) / 2));
});

export function evaluate(pos) {
  let v = 0;
  for (let i = 0; i < 91; i++) {
    const p = pos.b[i];
    if (!p) continue;
    const t = typeOf(p),
      c = colorOf(p);
    let x = VALUE[t] + CEN[i] * CENTER[t];
    if (VALUE[t] === 100) x += (c ? 10 - cells[i].y : cells[i].y + 10) * 3.1;
    v += c === pos.side ? x : -x;
  }
  return v;
}

export class Searcher {
  constructor(bits = 20) {
    this.mask = (1 << bits) - 1;
    const n = 1 << bits;
    this.tk = new Int32Array(n);
    this.tm = new Int32Array(n);
    this.ts = new Int32Array(n);
    this.td = new Int8Array(n);
    this.tf = new Int8Array(n);
    this.hist = new Int32Array(91 * 91);
    this.killers = new Int32Array(128);
  }

  score(pos, m, ttm, ply) {
    if (m === ttm) return 1e7;
    const f = m & 127,
      t = (m >> 7) & 127,
      fl = m >> 14,
      v = pos.b[t];
    if (v) return 1e6 + 10 * VALUE[typeOf(v)] - VALUE[typeOf(pos.b[f])] / 10;
    if (fl === 4) return 9e5;
    if (fl === 2) return 1e6;
    if (m === this.killers[ply * 2] || m === this.killers[ply * 2 + 1])
      return 8e5;
    return this.hist[f * 91 + t];
  }

  q(pos, a, b, ply, qd) {
    const chk = pos.inCheck();
    if (!chk) {
      const e = evaluate(pos);
      if (e >= b || qd > 8) return e;
      if (e > a) a = e;
    }
    const ms = pos.gen(!chk),
      sc = ms.map((m) => this.score(pos, m, 0, ply));
    let n = 0;
    for (let k = 0; k < ms.length; k++) {
      let j = k;
      for (let x = k + 1; x < ms.length; x++) if (sc[x] > sc[j]) j = x;
      [ms[k], ms[j]] = [ms[j], ms[k]];
      [sc[k], sc[j]] = [sc[j], sc[k]];
      pos.make(ms[k]);
      if (pos.attacked(pos.k[pos.side ^ 1], pos.side)) {
        pos.undo();
        continue;
      }
      n++;
      const s = -this.q(pos, -b, -a, ply + 1, qd + 1);
      pos.undo();
      if (s >= b) return s;
      if (s > a) a = s;
    }
    if (!n && chk) return -MATE + ply;
    return a;
  }

  ab(pos, d, a, b, ply) {
    if ((++this.nodes & 1023) === 0 && this.hard && performance.now() > this.dl)
      this.stop = true;
    if (this.stop) return 0;
    if (pos.hc >= 100 || pos.rep()) return 0;
    const chk = pos.inCheck();
    if (chk) d++;
    if (d <= 0) return this.q(pos, a, b, ply, 0);
    const pv = b - a > 1,
      i = pos.h & this.mask;
    let ttm = 0;
    if (this.tk[i] === pos.h) {
      ttm = this.tm[i];
      if (!pv && this.td[i] >= d) {
        const s = this.ts[i],
          f = this.tf[i];
        if (f === 0 || (f === 1 && s >= b) || (f === 2 && s <= a)) return s;
      }
    }
    if (!pv && !chk && d >= 3 && pos.hasMaterial()) {
      pos.nul();
      const s = -this.ab(pos, d - 3, -b, -b + 1, ply + 1);
      pos.unnul();
      if (this.stop) return 0;
      if (s >= b) return b;
    }
    const ms = pos.gen(false),
      sc = ms.map((m) => this.score(pos, m, ttm, ply));
    const oa = a;
    let best = -INF,
      bm = 0,
      n = 0;
    for (let k = 0; k < ms.length; k++) {
      let j = k;
      for (let x = k + 1; x < ms.length; x++) if (sc[x] > sc[j]) j = x;
      [ms[k], ms[j]] = [ms[j], ms[k]];
      [sc[k], sc[j]] = [sc[j], sc[k]];
      const m = ms[k];
      pos.make(m);
      if (pos.attacked(pos.k[pos.side ^ 1], pos.side)) {
        pos.undo();
        continue;
      }
      n++;
      const quiet = !pos.sc[pos.n - 1] && m >> 14 !== 4;
      let s;
      if (n > 4 && d >= 3 && quiet && !chk) {
        s = -this.ab(pos, d - 2, -a - 1, -a, ply + 1);
        if (s > a) s = -this.ab(pos, d - 1, -b, -a, ply + 1);
      } else if (n > 1) {
        s = -this.ab(pos, d - 1, -a - 1, -a, ply + 1);
        if (s > a && s < b) s = -this.ab(pos, d - 1, -b, -a, ply + 1);
      } else s = -this.ab(pos, d - 1, -b, -a, ply + 1);
      pos.undo();
      if (this.stop) return 0;
      if (s > best) {
        best = s;
        bm = m;
        if (s > a) {
          a = s;
          if (a >= b) {
            if (quiet) {
              this.killers[ply * 2 + 1] = this.killers[ply * 2];
              this.killers[ply * 2] = m;
              this.hist[(m & 127) * 91 + ((m >> 7) & 127)] += d * d;
            }
            break;
          }
        }
      }
    }
    if (!n) return chk ? -MATE + ply : 0;
    this.tk[i] = pos.h;
    this.tm[i] = bm;
    this.ts[i] = best;
    this.td[i] = d;
    this.tf[i] = best <= oa ? 2 : best >= b ? 1 : 0;
    return best;
  }

  search(pos, o) {
    const { depth = 4, time = 1000, multi = 0, noise = 0 } = o;
    this.dl = performance.now() + time;
    this.stop = false;
    this.nodes = 0;
    this.hard = false;
    this.killers.fill(0);
    this.hist.fill(0);
    const all = pos.legal();
    if (!all.length) return { lines: [], depth: 0 };
    let lines = all.map((m) => ({ m, s: 0 })),
      done = 0;
    const full = multi > 1 || noise > 0;
    for (let d = 1; d <= depth; d++) {
      this.hard = d > 1;
      let al = -INF;
      const res = [];
      for (const l of lines) {
        pos.make(l.m);
        const s = -this.ab(pos, d - 1, -INF, full ? INF : -al, 1);
        pos.undo();
        if (this.stop) break;
        res.push({ m: l.m, s });
        if (s > al) al = s;
      }
      if (this.stop) break;
      res.sort((x, y) => y.s - x.s);
      lines = res;
      done = d;
      if (Math.abs(res[0].s) > MATE - 100) break;
    }
    return { lines, depth: done, nodes: this.nodes };
  }

  pick(lines, noise) {
    let best = lines[0],
      bv = -INF;
    for (const l of lines) {
      const w =
        Math.abs(l.s) > MATE - 100
          ? l.s
          : l.s + (Math.random() - 0.5) * 2 * noise;
      if (w > bv) {
        bv = w;
        best = l;
      }
    }
    return best;
  }
}

export const fresh = (pos) => Position.from(pos);
