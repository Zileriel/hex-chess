import { BOARD_SIZE, rays, offsetTargets } from "../core/board.js";
import { PIECES } from "../core/pieces.js";
import {
  SETUP,
  PAWN_START,
  KING_START,
  CASTLES,
  CASTLE_MASK,
  PAWN_FORWARD,
  PAWN_CAPTURE,
} from "../core/variant.js";

export const TYPES = Object.keys(PIECES);
const DEF = TYPES.map((t) => PIECES[t]);
const TI = Object.fromEntries(TYPES.map((t, i) => [t, i]));
const PI = DEF.findIndex((d) => d.pawn);
const KI = DEF.findIndex((d) => d.king);
const RI = DEF.findIndex((d) => d.castleRook);
const PROMO = TI[DEF[PI].promoteTo];
export const code = (t, c) =>
  (((typeof t === "string" ? TI[t] : t) << 1) | c) + 1;
export const typeOf = (p) => (p - 1) >> 1;
export const colorOf = (p) => (p - 1) & 1;
export const VALUE = DEF.map((d) => d.value);
export const CENTER = DEF.map((d) => (d.pawn || d.king ? 0 : (d.center ?? 3)));
const JUMP = DEF.map((d) => (d.jump ? offsetTargets(d.jump) : null));
export const mv = (f, t, fl = 0) => f | (t << 7) | (fl << 14);
export const decode = (m) => ({
  from: m & 127,
  to: (m >> 7) & 127,
  flag: m >> 14,
});

let seed = 0x9e3779b9;
const rnd = () => {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return seed | 0;
};
const ZP = Int32Array.from({ length: BOARD_SIZE * 32 }, rnd);
const ZE = Int32Array.from({ length: BOARD_SIZE + 1 }, rnd);
const ZC = Int32Array.from({ length: 16 }, rnd);
const ZS = rnd();

export class Position {
  constructor() {
    this.b = new Int8Array(BOARD_SIZE);
    this.side = 0;
    this.ep = -1;
    this.epp = -1;
    this.cr = 15;
    this.hc = 0;
    this.k = [0, 0];
    this.h = 0;
    this.n = 0;
    this.sm = new Int32Array(512);
    this.sc = new Int8Array(512);
    this.se = new Int16Array(512);
    this.sp = new Int16Array(512);
    this.sr = new Int8Array(512);
    this.sk = new Int16Array(512);
    this.sh = new Int32Array(512);
  }

  static start() {
    const p = new Position();
    for (const { t, c, i } of SETUP) p.b[i] = code(t, c);
    p.finish();
    return p;
  }

  static from(d) {
    const p = new Position();
    p.b.set(d.b);
    p.side = d.side;
    p.ep = d.ep;
    p.epp = d.epp;
    p.cr = d.cr;
    p.hc = d.hc;
    p.finish();
    return p;
  }

  toJSON() {
    return {
      b: Array.from(this.b),
      side: this.side,
      ep: this.ep,
      epp: this.epp,
      cr: this.cr,
      hc: this.hc,
    };
  }

  finish() {
    let h = 0;
    for (let i = 0; i < BOARD_SIZE; i++) {
      const p = this.b[i];
      if (!p) continue;
      h ^= ZP[i * 32 + p];
      if (typeOf(p) === KI) this.k[colorOf(p)] = i;
    }
    h ^= ZC[this.cr];
    if (this.side) h ^= ZS;
    if (this.ep >= 0) h ^= ZE[this.ep];
    this.h = h;
  }

  attacked(i, by) {
    const b = this.b,
      r = rays[i];
    for (const d of PAWN_CAPTURE[by]) {
      const a = r[(d + 3) % 6][0];
      if (a !== undefined && b[a] === code(PI, by)) return true;
    }
    for (let t = 0; t < DEF.length; t++) {
      const d = DEF[t];
      if (d.pawn) continue;
      const p = code(t, by);
      if (d.jump) for (const j of JUMP[t][i]) if (b[j] === p) return true;
      if (d.step)
        for (const k of d.step) {
          const a = r[k][0];
          if (a !== undefined && b[a] === p) return true;
        }
      if (d.slide)
        for (const k of d.slide)
          for (const a of r[k]) {
            if (b[a]) {
              if (b[a] === p) return true;
              break;
            }
          }
    }
    return false;
  }

  inCheck() {
    return this.attacked(this.k[this.side], this.side ^ 1);
  }

  hasMaterial() {
    for (let i = 0; i < BOARD_SIZE; i++) {
      const p = this.b[i];
      if (p && colorOf(p) === this.side) {
        const t = typeOf(p);
        if (t !== PI && t !== KI) return true;
      }
    }
    return false;
  }

  gen(caps) {
    const b = this.b,
      s = this.side,
      o = s ^ 1,
      out = [];
    for (let i = 0; i < BOARD_SIZE; i++) {
      const p = b[i];
      if (!p || colorOf(p) !== s) continue;
      const t = typeOf(p),
        d = DEF[t],
        r = rays[i];
      if (d.pawn) {
        const f = PAWN_FORWARD[s],
          a = r[f][0];
        if (a !== undefined && !b[a]) {
          const pr = !r[f][1] && !rays[a][f].length;
          const promo = !rays[a][f].length;
          if (!caps || promo) out.push(mv(i, a, promo ? 4 : 0));
          const a2 = r[f][1];
          if (!caps && PAWN_START[s].has(i) && a2 !== undefined && !b[a2])
            out.push(mv(i, a2, 1));
        }
        for (const c of PAWN_CAPTURE[s]) {
          const x = r[c][0];
          if (x === undefined) continue;
          const q = b[x];
          if (q && colorOf(q) === o)
            out.push(mv(i, x, rays[x][f].length ? 0 : 4));
          else if (!q && x === this.ep) out.push(mv(i, x, 2));
        }
        continue;
      }
      const tgt = (a) => {
        const q = b[a];
        if (!q) {
          if (!caps) out.push(mv(i, a));
        } else if (colorOf(q) === o) out.push(mv(i, a));
        return q;
      };
      if (d.jump) for (const a of JUMP[t][i]) tgt(a);
      if (d.step)
        for (const k of d.step) {
          const a = r[k][0];
          if (a !== undefined) tgt(a);
        }
      if (d.slide)
        for (const k of d.slide) for (const a of r[k]) if (tgt(a)) break;
      if (d.king && !caps && i === KING_START[s])
        for (const c of CASTLES[s])
          if (
            this.cr & c.bit &&
            b[c.rook] === code(RI, s) &&
            c.empty.every((j) => !b[j]) &&
            !this.attacked(i, o) &&
            c.safe.every((j) => !this.attacked(j, o))
          )
            out.push(mv(i, c.kt, 3));
    }
    return out;
  }

  make(m) {
    const f = m & 127,
      t = (m >> 7) & 127,
      fl = m >> 14,
      b = this.b,
      s = this.side,
      p = b[f],
      n = this.n++;
    this.sm[n] = m;
    this.se[n] = this.ep;
    this.sp[n] = this.epp;
    this.sr[n] = this.cr;
    this.sk[n] = this.hc;
    this.sh[n] = this.h;
    let h = this.h ^ ZC[this.cr] ^ ZS;
    if (this.ep >= 0) h ^= ZE[this.ep];
    let cap = b[t];
    if (fl === 2) {
      cap = b[this.epp];
      h ^= ZP[this.epp * 32 + cap];
      b[this.epp] = 0;
    } else if (cap) h ^= ZP[t * 32 + cap];
    this.sc[n] = cap;
    b[f] = 0;
    h ^= ZP[f * 32 + p];
    const q = fl === 4 ? code(PROMO, s) : p;
    b[t] = q;
    h ^= ZP[t * 32 + q];
    if (fl === 3) {
      const c = CASTLES[s].find((x) => x.kt === t),
        r = b[c.rook];
      b[c.rook] = 0;
      b[c.rt] = r;
      h ^= ZP[c.rook * 32 + r] ^ ZP[c.rt * 32 + r];
    }
    if (typeOf(p) === KI) this.k[s] = t;
    if (fl === 1) {
      this.ep = rays[f][PAWN_FORWARD[s]][0];
      this.epp = t;
      h ^= ZE[this.ep];
    } else this.ep = -1;
    this.cr &= ~(CASTLE_MASK[f] | CASTLE_MASK[t]);
    h ^= ZC[this.cr];
    this.hc = typeOf(p) === PI || cap ? 0 : this.hc + 1;
    this.side = s ^ 1;
    this.h = h;
  }

  undo() {
    const n = --this.n,
      m = this.sm[n],
      f = m & 127,
      t = (m >> 7) & 127,
      fl = m >> 14,
      b = this.b,
      s = this.side ^ 1,
      cap = this.sc[n];
    this.side = s;
    const p = fl === 4 ? code(PI, s) : b[t];
    b[f] = p;
    b[t] = 0;
    if (fl === 2) b[this.sp[n]] = cap;
    else b[t] = cap;
    if (fl === 3) {
      const c = CASTLES[s].find((x) => x.kt === t);
      b[c.rook] = b[c.rt];
      b[c.rt] = 0;
    }
    if (typeOf(p) === KI) this.k[s] = f;
    this.ep = this.se[n];
    this.epp = this.sp[n];
    this.cr = this.sr[n];
    this.hc = this.sk[n];
    this.h = this.sh[n];
  }

  nul() {
    const n = this.n++;
    this.se[n] = this.ep;
    this.sh[n] = this.h;
    this.sm[n] = 0;
    if (this.ep >= 0) this.h ^= ZE[this.ep];
    this.ep = -1;
    this.side ^= 1;
    this.h ^= ZS;
  }

  unnul() {
    const n = --this.n;
    this.side ^= 1;
    this.ep = this.se[n];
    this.h = this.sh[n];
  }

  rep() {
    for (let i = this.n - 2, e = Math.max(0, this.n - this.hc); i >= e; i -= 2)
      if (this.sh[i] === this.h) return true;
    return false;
  }

  legal() {
    const out = [];
    for (const m of this.gen(false)) {
      this.make(m);
      if (!this.attacked(this.k[this.side ^ 1], this.side)) out.push(m);
      this.undo();
    }
    return out;
  }
}
