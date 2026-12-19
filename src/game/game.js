import {
  Position,
  TYPES,
  typeOf,
  colorOf,
  decode,
} from "../engine/position.js";
import { CASTLES } from "../core/variant.js";
import { PIECES } from "../core/pieces.js";
import { name, cells, FILES } from "../core/board.js";

const KING = TYPES.findIndex((t) => PIECES[t].king);

export class Game {
  constructor(pos = Position.start()) {
    this.pos = pos;
    this.moves = [];
    this.sans = [];
    this.snaps = [pos.toJSON()];
    this.hashes = [pos.h];
    this.captures = [];
    this.grades = [];
    this._legal = null;
  }

  get ply() {
    return this.moves.length;
  }

  legal() {
    return this._legal || (this._legal = this.pos.legal());
  }

  positionAt(k) {
    return Position.from(this.snaps[k]);
  }

  san(m) {
    const { from, to, flag } = decode(m),
      b = this.pos.b,
      p = b[from];
    const t = TYPES[typeOf(p)],
      d = PIECES[t];
    if (flag === 3)
      return CASTLES[colorOf(p)].find((c) => c.kt === to).queen
        ? "O-O-O"
        : "O-O";
    const cap = b[to] || flag === 2;
    let s = d.pawn ? (cap ? FILES[cells[from].c] : "") : d.letter || t;
    if (
      !d.pawn &&
      this.legal().some(
        (o) => o !== m && ((o >> 7) & 127) === to && b[o & 127] === p,
      )
    )
      s += FILES[cells[from].c];
    s += (cap ? "x" : "") + name(to);
    if (flag === 4) s += "=" + (PIECES[d.promoteTo].letter || d.promoteTo);
    return s;
  }

  play(m) {
    const san = this.san(m),
      { flag } = decode(m);
    this.pos.make(m);
    this._legal = null;
    const check = this.pos.inCheck(),
      mate = check && !this.legal().length;
    this.moves.push(m);
    this.sans.push(san + (check ? (mate ? "#" : "+") : ""));
    this.snaps.push(this.pos.toJSON());
    this.hashes.push(this.pos.h);
    const cap = this.pos.sc[this.pos.n - 1];
    this.captures.push(cap);
    return { check, cap, flag };
  }

  undo(n) {
    while (n-- > 0 && this.moves.length) {
      this.pos.undo();
      this.moves.pop();
      this.sans.pop();
      this.snaps.pop();
      this.hashes.pop();
      this.captures.pop();
    }
    this.grades.length = Math.min(this.grades.length, this.moves.length);
    this._legal = null;
  }

  status() {
    const p = this.pos;
    if (!this.legal().length) {
      if (p.inCheck())
        return {
          over: true,
          winner: p.side ^ 1,
          by: "Checkmate",
          text: `Checkmate — ${p.side ? "White" : "Black"} wins`,
        };
      return {
        over: true,
        winner: null,
        by: "Stalemate",
        text: "Stalemate — draw",
      };
    }
    if (p.hc >= 100)
      return {
        over: true,
        winner: null,
        by: "50-move rule",
        text: "Draw — 50-move rule",
      };
    if (this.hashes.filter((h) => h === p.h).length >= 3)
      return {
        over: true,
        winner: null,
        by: "Threefold repetition",
        text: "Draw — threefold repetition",
      };
    if (p.b.every((x) => !x || typeOf(x) === KING))
      return {
        over: true,
        winner: null,
        by: "Insufficient material",
        text: "Draw — insufficient material",
      };
    return { over: false };
  }
}
