import {
  Position,
  decode,
  VALUE,
  typeOf,
  colorOf,
} from "../engine/position.js";
import { MATE } from "../engine/search.js";

const CROWN = `<svg viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor"><path d="M1 12h14v2H1zM1 4l3.5 4L8 2l3.5 6L15 4l-1 7H2z"/></svg>`;

export const GRADES = {
  brilliant: { label: "Brilliant", icon: "bi-stars", color: "#1baca6" },
  great: { label: "Great move", icon: "bi-exclamation-lg", color: "#5b8baf" },
  best: { label: "Best move", icon: "bi-star-fill", color: "#7fb23d" },
  excellent: {
    label: "Excellent",
    icon: "bi-hand-thumbs-up-fill",
    color: "#96bc4b",
  },
  good: { label: "Good", icon: "bi-check-lg", color: "#8c9a86" },
  book: { label: "Book", icon: "bi-book-fill", color: "#a88865" },
  inaccuracy: { label: "Inaccuracy", icon: "bi-dash-lg", color: "#e0b020" },
  mistake: { label: "Mistake", icon: "bi-question-lg", color: "#e58f2a" },
  blunder: { label: "Blunder", icon: "bi-x-lg", color: "#ca3431" },
  win: { label: "Winner", html: CROWN, color: "#e0b020" },
  lose: { label: "Lost", icon: "bi-flag-fill", color: "#ca3431" },
  draw: { label: "Draw", icon: "bi-pause-fill", color: "#8c9a86" },
};

export const winPct = (cp) =>
  50 +
  50 *
    (2 / (1 + Math.exp(-0.00368208 * Math.max(-4000, Math.min(4000, cp)))) - 1);

export const moveAccuracy = (loss) =>
  Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));

export function fmtScore(cp) {
  if (Math.abs(cp) >= MATE - 100) {
    const n = Math.ceil((MATE - Math.abs(cp)) / 2);
    return (cp > 0 ? "" : "-") + "M" + n;
  }
  const v = cp / 100;
  return (v > 0 ? "+" : "") + v.toFixed(1);
}

const pov = (cp, side) => (side ? -cp : cp);

function sacrifice(pos, move) {
  const { from, to } = decode(move),
    p = pos.b[from],
    t = typeOf(p);
  if (VALUE[t] < 300) return false;
  const cap = pos.b[to],
    gain = cap ? VALUE[typeOf(cap)] : 0;
  const q = Position.from(pos.toJSON());
  q.make(move);
  const own = colorOf(p);
  const net = VALUE[t] - gain;
  return (
    net >= 200 &&
    q.attacked(to, own ^ 1) &&
    (!q.attacked(to, own) || net >= 500)
  );
}

export function gradeMove({ before, after, posBefore, move, ply }) {
  const side = posBefore.side;
  const best = winPct(pov(before.score, side)),
    now = winPct(pov(after.score, side));
  const loss = Math.max(0, best - now);
  const top = before.lines.length > 0 && before.lines[0].move === move;
  let grade;
  if (top || loss < 0.5) {
    const second = before.lines[1];
    const gap = second ? best - winPct(pov(second.score, side)) : 0;
    if (sacrifice(posBefore, move) && now >= 45 && best < 85)
      grade = "brilliant";
    else if (top && gap >= 12) grade = "great";
    else grade = top ? "best" : "excellent";
  } else if (ply <= 8 && loss < 3) grade = "book";
  else if (loss < 2) grade = "excellent";
  else if (loss < 5) grade = "good";
  else if (loss < 10) grade = "inaccuracy";
  else if (loss < 20) grade = "mistake";
  else grade = "blunder";
  return { grade, loss };
}
