export const FILES = "abcdefghikl";
const hgt = (c) => 11 - Math.abs(c - 5);
export const cells = [];
const grid = new Int16Array(253).fill(-1);
for (let c = 0; c < 11; c++) {
  const h = hgt(c);
  for (let r = 1; r <= h; r++) {
    const y = 2 * r - h - 1;
    grid[c * 23 + y + 11] = cells.push({ c, y, r }) - 1;
  }
}
export const at = (c, y) =>
  c < 0 || c > 10 || y < -10 || y > 10 ? -1 : grid[c * 23 + y + 11];
export const index = (n) => {
  const c = FILES.indexOf(n[0]);
  return at(c, 2 * +n.slice(1) - hgt(c) - 1);
};
export const name = (i) => FILES[cells[i].c] + cells[i].r;
export const mirror = (i) => at(cells[i].c, -cells[i].y);
export const DIRS = [
  [0, 2],
  [1, 1],
  [1, -1],
  [0, -2],
  [-1, -1],
  [-1, 1],
  [2, 0],
  [-2, 0],
];
export const rays = cells.map((q) =>
  DIRS.map(([dx, dy]) => {
    const a = [];
    let c = q.c + dx,
      y = q.y + dy,
      i;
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
