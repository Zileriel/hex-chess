export const FILES = "abcdefghi";
export const MAX_RANK = 10;
export const CENTER_FILE = Math.floor(FILES.length / 2);

export const heightOf = (c) => MAX_RANK - Math.abs(c - CENTER_FILE);

const GRID_HEIGHT = MAX_RANK * 2 - 1;
const MIN_Y = -(MAX_RANK - 1);

export const cells = [];
const grid = new Int16Array(FILES.length * GRID_HEIGHT).fill(-1);

for (let c = 0; c < FILES.length; c++) {
  const h = heightOf(c);

  for (let r = 1; r <= h; r++) {
    const y = 2 * r - h - 1;
    grid[c * GRID_HEIGHT + y - MIN_Y] = cells.push({ c, y, r }) - 1;
  }
}

export const BOARD_SIZE = cells.length;

export const at = (c, y) =>
  c < 0 || c >= FILES.length || y < MIN_Y || y > MAX_RANK - 1
    ? -1
    : grid[c * GRID_HEIGHT + y - MIN_Y];

export const index = (n) => {
  const c = FILES.indexOf(n[0]);
  const r = Number(n.slice(1));

  if (c < 0 || !Number.isInteger(r) || r < 1 || r > heightOf(c)) return -1;

  return at(c, 2 * r - heightOf(c) - 1);
};

export const name = (i) => FILES[cells[i].c] + cells[i].r;
export const mirror = (i) => at(cells[i].c, -cells[i].y);

export const DIRS = [
  // Edges
  [0, 2],
  [1, 1],
  [1, -1],
  [0, -2],
  [-1, -1],
  [-1, 1],
  // Diagonals
  [2, 0],
  [-2, 0],
  [1, 3],
  [-1, 3],
  [1, -3],
  [-1, -3],
];

export const rays = cells.map((q) =>
  DIRS.map(([dx, dy]) => {
    const a = [];
    let c = q.c + dx;
    let y = q.y + dy;
    let i;

    while ((i = at(c, y)) >= 0) {
      a.push(i);
      c += dx;
      y += dy;
    }

    return a;
  }),
);

export const offsetTargets = (offs) =>
  cells.map((q) =>
    offs.map(([dx, dy]) => at(q.c + dx, q.y + dy)).filter((i) => i >= 0),
  );
