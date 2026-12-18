import { mirrorPuzzle } from "../engine/setup.js";
import { index } from "../core/board.js";

const raw = [
  {
    id: 1,
    name: "Open Door",
    rating: 400,
    theme: "Mate in 1",
    w: "Qe2 Ki6",
    b: "Kl2",
    solution: ["e2-i3"],
  },
  {
    id: 2,
    name: "Diagonal Dagger",
    rating: 450,
    theme: "Mate in 1",
    w: "Kd1 Bf3 Qf5",
    b: "Kf2",
    solution: ["f3-h1"],
    flip: true,
  },
  {
    id: 3,
    name: "Long Reach",
    rating: 550,
    theme: "Mate in 1",
    w: "Kb5 Qd2 Be5",
    b: "Ka3",
    solution: ["e5-c3"],
  },
  {
    id: 4,
    name: "Crowded Court",
    rating: 650,
    theme: "Mate in 1",
    w: "Kb5 Bi5",
    b: "Ka6 Nc7 Ng4",
    solution: ["i5-c8"],
    flip: true,
  },
  {
    id: 5,
    name: "Rook Lift",
    rating: 700,
    theme: "Mate in 1",
    w: "Qf9 Ri2 Ki4",
    b: "Ke10 Pl2",
    solution: ["i2-e3"],
  },
  {
    id: 6,
    name: "Twin Diagonals",
    rating: 800,
    theme: "Mate in 2",
    w: "Bd7 Qg2 Ki2",
    b: "Kf10",
    solution: ["g2-g9", "f10-f11", "d7-b7"],
  },
  {
    id: 7,
    name: "Tightening Net",
    rating: 900,
    theme: "Mate in 2",
    w: "Kh8 Bi4 Qi7",
    b: "Ke1",
    solution: ["i7-a2", "e1-f1", "i4-c1"],
    flip: true,
  },
  {
    id: 8,
    name: "Silent Rook",
    rating: 1000,
    theme: "Mate in 2",
    w: "Qe5 Kf4 Rh4",
    b: "Kc1 Pk3",
    solution: ["e5-e3", "c1-d1", "h4-h1"],
  },
  {
    id: 9,
    name: "Last Square",
    rating: 1100,
    theme: "Mate in 2",
    w: "Kc8 Qe6 Rg6",
    b: "Kk6",
    solution: ["e6-h7", "k6-l6", "g6-l4"],
    flip: true,
  },
  {
    id: 10,
    name: "Quiet Corner",
    rating: 1200,
    theme: "Mate in 2",
    w: "Bd6 Ri5 Ki6",
    b: "Ka5 Nc1",
    solution: ["d6-c6", "c1-d4", "i5-a4"],
  },
  {
    id: 11,
    name: "Queen's Ladder",
    rating: 1300,
    theme: "Mate in 3",
    w: "Qf7 Ki5 Pk5",
    b: "Kc6",
    solution: ["f7-e7", "c6-b5", "e7-d6", "b5-a4", "d6-c5"],
    flip: true,
  },
  {
    id: 12,
    name: "Pawn's Ascent",
    rating: 1450,
    theme: "Mate in 3",
    w: "Pb5 Qg3 Kg4",
    b: "Kd2",
    solution: ["b5-b6", "d2-d3", "b6-b7", "d3-d2", "b7-b1"],
  },
  {
    id: 13,
    name: "Slow Squeeze",
    rating: 1550,
    theme: "Mate in 3",
    w: "Ka5 Nd4 Bd9",
    b: "Kd8",
    solution: ["d9-f9", "d8-c7", "d4-b5", "c7-b7", "f9-d7"],
    flip: true,
  },
  {
    id: 14,
    name: "Hoofbeats",
    rating: 1700,
    theme: "Mate in 3",
    w: "Pd1 Be9 Kf3 Nh3",
    b: "Kl6",
    solution: ["e9-f10", "l6-k7", "f10-h8", "k7-l6", "h3-i5"],
  },
  {
    id: 15,
    name: "Grand Design",
    rating: 1850,
    theme: "Mate in 3",
    w: "Ra4 Kc7 Nf4 Bg5",
    b: "Kc1",
    solution: ["a4-e6", "c1-d2", "g5-c2", "d2-c1", "e6-e2"],
    flip: true,
  },
];

const isValidPuzzle = (p) => {
  const validSide = (side) =>
    side
      .split(/\s+/)
      .filter(Boolean)
      .every((piece) => index(piece.slice(1)) >= 0);

  const validSolution = (move) =>
    move.split("-").every((square) => index(square) >= 0);

  return validSide(p.w) && validSide(p.b) && p.solution.every(validSolution);
};

export const PUZZLES = raw
  .filter(isValidPuzzle)
  .map((p) => (p.flip ? mirrorPuzzle({ ...p, side: 0 }) : { ...p, side: 0 }))
  .sort((a, b) => a.rating - b.rating);
