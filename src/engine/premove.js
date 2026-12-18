import { rays, offsetTargets } from "../core/board.js";
import { PIECES } from "../core/pieces.js";
import { PAWN_START, PAWN_FORWARD, PAWN_CAPTURE } from "../core/variant.js";
import { TYPES, typeOf, colorOf, mv } from "./position.js";

const JUMP = TYPES.map((t) =>
  PIECES[t].jump ? offsetTargets(PIECES[t].jump) : null,
);

export function premoveMoves(b, i, side) {
  const p = b[i];
  if (!p || colorOf(p) !== side) return [];
  const t = typeOf(p),
    d = PIECES[TYPES[t]],
    r = rays[i],
    out = [];
  const free = (a) => !b[a] || colorOf(b[a]) !== side;
  if (d.pawn) {
    const f = PAWN_FORWARD[side],
      a = r[f][0];
    if (a !== undefined && free(a)) {
      out.push(mv(i, a, rays[a][f].length ? 0 : 4));
      const a2 = r[f][1];
      if (PAWN_START[side].has(i) && a2 !== undefined && free(a2))
        out.push(mv(i, a2, 1));
    }
    for (const c of PAWN_CAPTURE[side]) {
      const x = r[c][0];
      if (x !== undefined && free(x))
        out.push(mv(i, x, rays[x][f].length ? 0 : 4));
    }
    return out;
  }
  if (d.jump) for (const a of JUMP[t][i]) if (free(a)) out.push(mv(i, a));
  if (d.step)
    for (const k of d.step) {
      const a = r[k][0];
      if (a !== undefined && free(a)) out.push(mv(i, a));
    }
  if (d.slide)
    for (const k of d.slide)
      for (const a of r[k]) {
        if (b[a] && colorOf(b[a]) === side) break;
        out.push(mv(i, a));
      }
  return out;
}
