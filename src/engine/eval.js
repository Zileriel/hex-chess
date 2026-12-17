import { TYPES, VALUE, CENTER, typeOf, colorOf } from "./position.js";
import { cells } from "../core/board.js";
import { PIECES } from "../core/pieces.js";

const PAWN = TYPES.findIndex((t) => PIECES[t].pawn);
const KING = TYPES.findIndex((t) => PIECES[t].king);
const PAIR = TYPES.map((t) => PIECES[t].pair || 0);

const CEN = cells.map((q) => {
  const dc = Math.abs(q.c - 5),
    dy = Math.abs(q.y);
  return 6 - (dc + Math.max(0, (dy - dc) / 2));
});

export function evaluate(pos) {
  const sc = [0, 0];
  const cnt = [new Int8Array(TYPES.length), new Int8Array(TYPES.length)];
  const pw = [[], []];
  let mat = 0;
  for (let i = 0; i < 91; i++) {
    const p = pos.b[i];
    if (!p) continue;
    const t = typeOf(p),
      c = colorOf(p),
      y = cells[i].y;
    sc[c] += VALUE[t] + CEN[i] * CENTER[t];
    cnt[c][t]++;
    if (t === PAWN) {
      sc[c] += (c ? 10 - y : y + 10) * 3.1;
      pw[c].push(i);
    } else if (t !== KING) mat += VALUE[t];
  }
  for (let c = 0; c < 2; c++) {
    for (let t = 0; t < TYPES.length; t++)
      if (PAIR[t] && cnt[c][t] > 1) sc[c] += PAIR[t];
    for (const i of pw[c]) {
      const q = cells[i];
      let free = true;
      for (const j of pw[c ^ 1]) {
        const r = cells[j];
        if (Math.abs(r.c - q.c) <= 1 && (c ? r.y < q.y : r.y > q.y)) {
          free = false;
          break;
        }
      }
      if (free) sc[c] += 8 + (c ? 10 - q.y : q.y + 10) * 2.5;
    }
    if (mat < 1600) sc[c] += CEN[pos.k[c]] * 7;
  }
  return sc[pos.side] - sc[pos.side ^ 1] + 12;
}
