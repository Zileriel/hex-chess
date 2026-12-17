import { index, mirror } from "./board.js";

const L = (s) => s.split(" ").map(index);
const white = {
  P: L("b2 c2 d3 e4 f5 g4 h3 i2 k2"),
  R: L("c1 k1"),
  N: L("d1 i1"),
  B: L("e1 h1"),
  Q: L("g1"),
  K: L("f1"),
};

export const SETUP = Object.entries(white).flatMap(([t, a]) =>
  a.flatMap((i) => [
    { t, c: 0, i },
    { t, c: 1, i: mirror(i) },
  ]),
);
export const PAWN_START = [new Set(white.P), new Set(white.P.map(mirror))];
export const KING_START = [index("f1"), mirror(index("f1"))];

const base = [
  {
    bit: 1,
    rook: "k1",
    kt: "h1",
    rt: "g1",
    empty: "g1 h1 i1",
    safe: "g1 h1",
    queen: false,
  },
  {
    bit: 2,
    rook: "c1",
    kt: "d1",
    rt: "e1",
    empty: "e1 d1",
    safe: "e1 d1",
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
export const CASTLE_MASK = new Int8Array(91);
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
