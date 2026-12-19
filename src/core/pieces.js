const EDGE = [
  [0, 2],
  [1, 1],
  [1, -1],
  [0, -2],
  [-1, -1],
  [-1, 1],
];
const knightJumps = [];
for (let k = 0; k < 6; k++)
  for (const s of [1, 5]) {
    const e = EDGE[(k + s) % 6];
    knightJumps.push([2 * EDGE[k][0] + e[0], 2 * EDGE[k][1] + e[1]]);
  }

export const PIECES = {
  K: {
    name: "King",
    letter: "K",
    value: 0,
    king: true,
    step: [0, 1, 2, 3, 4, 5],
    glyph: "♚",
    desc: "Moves one hex in any of the 6 edge directions. It can never move into check.",
    size: [52, 107],
  },
  Q: {
    name: "Queen",
    letter: "Q",
    value: 950,
    slide: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    center: 2,
    glyph: "♛",
    desc: "Slides any distance in all 12 directions: the 6 edge directions plus the 6 diagonals through the hex corners.",
    size: [92, 108],
  },
  R: {
    name: "Rook",
    letter: "R",
    value: 500,
    slide: [0, 1, 2, 3, 4, 5],
    castleRook: true,
    glyph: "♜",
    desc: "Slides any distance along the 6 edge directions: vertically and along the 4 slanted lines.",
    size: [79, 101],
  },
  B: {
    name: "Bishop",
    letter: "B",
    value: 300,
    slide: [6, 7, 8, 9, 10, 11],
    pair: 30,
    glyph: "♝",
    desc: "Slides any distance along the 6 diagonals through the hex corners. It always stays on one colour.",
    size: [57, 108],
  },
  N: {
    name: "Knight",
    letter: "N",
    value: 320,
    jump: knightJumps,
    center: 4,
    glyph: "♞",
    desc: "Jumps over pieces: 2 hexes straight in any of the 6 edge directions, then 1 hex angled outward to either side (12 destinations).",
    size: [85, 105],
  },
  P: {
    name: "Pawn",
    letter: "P",
    value: 100,
    pawn: true,
    promoteTo: "Q",
    glyph: "♟︎",
    desc: "Moves 1 hex forward, or 2 from its starting hex. Captures on the touching hexes diagonally ahead. Promotes to a queen at the end of its file.",
    size: [54, 89],
  },
};
