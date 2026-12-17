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
    value: 0,
    king: true,
    step: [0, 1, 2, 3, 4, 5, 6, 7],
    glyph: "♚",
    sprite: "king",
  },
  Q: {
    name: "Queen",
    value: 850,
    slide: [0, 1, 2, 3, 4, 5, 6, 7],
    center: 2,
    glyph: "♛",
    sprite: "queen",
  },
  R: {
    name: "Rook",
    value: 500,
    slide: [0, 3, 6, 7],
    castleRook: true,
    glyph: "♜",
    sprite: "rook",
  },
  B: {
    name: "Bishop",
    value: 300,
    slide: [1, 2, 4, 5],
    glyph: "♝",
    sprite: "bishop",
  },
  N: {
    name: "Knight",
    value: 320,
    jump: knightJumps,
    center: 4,
    glyph: "♞",
    sprite: "knight",
  },
  P: {
    name: "Pawn",
    value: 100,
    pawn: true,
    promoteTo: "Q",
    glyph: "♟",
    sprite: "pawn",
  },
};
