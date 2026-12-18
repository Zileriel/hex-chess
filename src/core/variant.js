import { BOARD_SIZE, index, mirror } from "./board.js";

const L = (s) => s.split(" ").map(index);

const white = {
  P: L("a2 b2 c2 d2 e2 f2 g2 h2 i2"),
  R: L("a1 i1"),
  N: L("b1 g1"),
  B: L("c1 f1 h1"),
  Q: L("d1"),
  K: L("e1"),
};

export const SETUP = Object.entries(white).flatMap(([t, a]) =>
  a.flatMap((i) => [
    { t, c: 0, i },
    { t, c: 1, i: mirror(i) },
  ]),
);

export const PAWN_START = [new Set(white.P), new Set(white.P.map(mirror))];

export const KING_START = [index("e1"), mirror(index("e1"))];

const base = [
  {
    bit: 1,
    rook: "i1",
    kt: "g1",
    rt: "f1",
    empty: "f1 g1 h1",
    safe: "f1 g1",
    queen: false,
  },
  {
    bit: 2,
    rook: "a1",
    kt: "c1",
    rt: "d1",
    empty: "d1 c1 b1",
    safe: "d1 c1",
    queen: true,
  },
];

const conv = (c, s) => {
  const f = s ? mirror : (x) => x;

  return {
    bit: c.bit << (s * 2),
    rook: f(index(c.rook)),
    kt: f(index(c.kt)),
    rt: f(index(c.rt)),
    empty: L(c.empty).map(f),
    safe: L(c.safe).map(f),
    queen: c.queen,
  };
};

export const CASTLES = [0, 1].map((s) => base.map((c) => conv(c, s)));

export const CASTLE_MASK = new Int8Array(BOARD_SIZE);

CASTLES.forEach((list, s) =>
  list.forEach((c) => {
    CASTLE_MASK[c.rook] |= c.bit;
    CASTLE_MASK[KING_START[s]] |= c.bit;
  }),
);

export const PAWN_FORWARD = [0, 3];

export const PAWN_CAPTURE = [
  [1, 5],
  [2, 4],
];
