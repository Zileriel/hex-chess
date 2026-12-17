import { mirrorPuzzle } from "../engine/setup.js";

const base = [
  { id: 1, rating: 400, side: 0, w: "Kf1 Rf4", b: "Kf11 Qf9" },
  { id: 2, rating: 450, side: 0, w: "Kf1 Qf5", b: "Kg10 Rh5" },
  { id: 3, rating: 500, side: 0, w: "Kf1 Pg9", b: "Ka3" },
  { id: 4, rating: 600, side: 0, w: "Kf1 Pf4", b: "Kb5 Rg5 Ne5" },
  { id: 5, rating: 650, side: 0, w: "Kf1 Ne3", b: "Ki5 Rd7" },
  { id: 6, rating: 700, side: 0, w: "Kf1 Rd5", b: "Kf8 Qf10" },
  { id: 7, rating: 750, side: 0, w: "Kf1 Ne6", b: "Ka3 Qg8 Rk2" },
  { id: 8, rating: 800, side: 0, w: "Kf1 Bd6", b: "Kk6 Ql6" },
  { id: 9, rating: 850, side: 0, w: "Kf1 Rf2", b: "Kb5 Bd5 Bh5" },
  { id: 10, rating: 900, side: 0, w: "Kf1 Qg7 Ri5", b: "Kl6" },
];

export const PUZZLES = [
  ...base,
  mirrorPuzzle(base[3], 11, 650),
  mirrorPuzzle(base[4], 12, 700),
  mirrorPuzzle(base[7], 13, 850),
  mirrorPuzzle(base[8], 14, 900),
  mirrorPuzzle(base[9], 15, 950),
].sort((a, b) => a.rating - b.rating);
