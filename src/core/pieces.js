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
    jump: [
      [2, 0],
      [1, 3],
      [-1, 3],
      [-2, 0],
      [-1, -3],
      [1, -3],
    ],
    glyph: "♚",
    desc: "Moves one tile in any of the 6 edge directions or to any of the 6 diagonally adjacent tiles. It can never move into check.",
    art: {
      body: "M-18 20 Q-21 16 -15 12 L-12 6 L-12 -7 Q-12 -12 -7 -12 L-4 -12 L-4 -20 L-10 -20 L-10 -25 L-4 -25 L-4 -31 L4 -31 L4 -25 L10 -25 L10 -20 L4 -20 L4 -12 L8 -12 Q13 -12 13 -7 L13 6 L16 12 Q21 16 18 20 Q0 24 -18 20Z",
      detail: ["M-11 1 L11 1 M-11 10 L11 10"],
    },
  },
  Q: {
    name: "Queen",
    letter: "Q",
    value: 850,
    slide: [0, 1, 2, 3, 4, 5, 6, 7],
    center: 2,
    glyph: "♛",
    desc: "Slides any distance in all 8 directions: the 6 edge-touching lines plus both horizontal lines through the hex corners.",
    art: {
      body: "M-18 20 Q-21 16 -15 12 L-13 5 L-18 -10 Q-19 -15 -15 -15 Q-12 -15 -10 -10 L-5 -1 L-3 -19 Q-2 -24 1 -24 Q4 -24 4 -19 L6 -1 L12 -12 Q15 -17 18 -13 Q21 -10 17 -5 L13 6 L15 12 Q21 16 18 20 Q0 24 -18 20Z",
      detail: ["M-12 13 Q0 17 12 13"],
      dots: [
        [-15, -14, 2.5, "accent"],
        [1, -23, 2.5, "accent"],
        [17, -12, 2.5, "accent"],
      ],
    },
  },
  R: {
    name: "Rook",
    letter: "R",
    value: 300,
    slide: [0, 3, 6, 7],
    castleRook: true,
    glyph: "♜",
    desc: "Slides any distance vertically, or horizontally through the hex corners (each step skips one column).",
    art: {
      body: "M-17 20 Q-20 17 -16 13 L-13 10 L-13 -10 L-17 -10 L-17 -23 L-7 -23 L-7 -17 L-3 -17 L-3 -23 L7 -23 L7 -17 L11 -17 L11 -23 L18 -23 L18 -10 L13 -10 L13 10 L16 13 Q20 17 17 20 Q0 24 -17 20Z",
      detail: ["M-12 -5 L12 -5 M-12 9 L12 9"],
    },
  },
  B: {
    name: "Bishop",
    letter: "B",
    value: 500,
    slide: [1, 2, 4, 5],
    pair: 30,
    glyph: "♝",
    desc: "Slides any distance along the 4 slanted lines. It never moves vertically.",
    art: {
      body: "M-16 20 Q-19 16 -13 12 L-7 8 Q-14 0 -11 -9 Q-8 -19 0 -25 Q8 -19 11 -9 Q14 0 7 8 L13 12 Q19 16 16 20 Q0 24 -16 20Z",
      detail: ["M-5 -14 L5 -4"],
      dots: [[0, -19, 2.4, "accent"]],
    },
  },
  N: {
    name: "Knight",
    letter: "N",
    value: 320,
    jump: knightJumps,
    center: 4,
    glyph: "♞",
    desc: "Jumps over pieces: 2 hexes straight in any of the 6 edge directions, then 1 hex angled outward to either side (12 destinations).",
    art: {
      body: "M-16 21 L16 21 C17 15 14 11 11 7 C13 0 15 -9 9 -17 L10 -25 L3 -20 L0 -27 L-4 -19 C-10 -17 -16 -11 -21 -3 C-23 0 -21 4 -17 4 C-14 4 -12 2 -9 0 C-7 3 -5 6 -7 10 C-10 14 -14 16 -16 21Z",
      detail: [
        "M8 -16 C4 -10 3 -2 6 6",
        "M2 -17 C-1 -12 -2 -6 0 0",
        "M-16 -2 C-13 -4 -11 -3 -9 0",
      ],
      dots: [
        [-8, -11, 1.9, "line"],
        [-18.5, -0.5, 1.1, "line"],
      ],
    },
  },
  P: {
    name: "Pawn",
    letter: "P",
    value: 100,
    pawn: true,
    promoteTo: "Q",
    glyph: "♟︎",
    desc: "Moves 1 hex forward, or 2 from its starting hex. Captures on the touching hexes diagonally ahead. Promotes to a queen at the end of its file.",
    art: {
      body: "M-13 18 Q-17 13 -12 7 L-7 1 Q-12 -4 -12 -12 Q-12 -23 0 -24 Q12 -23 12 -12 Q12 -4 7 1 L12 7 Q17 13 13 18 Q7 23 -13 18Z",
      detail: ["M-10 12 Q0 16 10 12"],
    },
  },
};
