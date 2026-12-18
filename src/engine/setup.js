import { Position, code } from "./position.js";
import { BOARD_SIZE, index, name, mirror } from "../core/board.js";

export function positionFrom({ w, b, side = 0 }) {
  const arr = new Array(BOARD_SIZE).fill(0);
  [
    [w, 0],
    [b, 1],
  ].forEach(([s, c]) =>
    s
      .split(" ")
      .filter(Boolean)
      .forEach((tok) => {
        arr[index(tok.slice(1))] = code(tok[0], c);
      }),
  );
  return Position.from({ b: arr, side, ep: -1, epp: -1, cr: 0, hc: 0 });
}

const flipTok = (tok) => tok[0] + name(mirror(index(tok.slice(1))));
const flipSide = (s) => s.split(" ").filter(Boolean).map(flipTok).join(" ");
const flipMove = (m) =>
  m
    .split("-")
    .map((n) => name(mirror(index(n))))
    .join("-");

export const mirrorPuzzle = (p) => ({
  ...p,
  w: flipSide(p.b),
  b: flipSide(p.w),
  side: p.side ^ 1,
  solution: p.solution.map(flipMove),
});
