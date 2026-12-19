import { PUZZLES } from "./puzzles.js";
import { positionFrom } from "../engine/setup.js";
import { name } from "../core/board.js";

const label = (m) => name(m & 127) + "-" + name((m >> 7) & 127);

export function verifyPuzzles() {
  const problems = [];
  for (const p of PUZZLES) {
    const tag = `#${p.id} ${p.name}`;
    const pos = positionFrom(p);
    if (pos.inCheck()) problems.push(`${tag}: side to move starts in check`);
    let ok = true;
    for (let i = 0; i < p.solution.length && ok; i++) {
      const m = pos.legal().find((x) => label(x) === p.solution[i]);
      if (m === undefined) {
        problems.push(`${tag}: step ${i + 1} (${p.solution[i]}) is not legal`);
        ok = false;
      } else pos.make(m);
    }
    if (p.solution.length % 2 === 0)
      problems.push(`${tag}: solution must end on a player move`);
    if (ok && p.mate) {
      if (!(pos.inCheck() && pos.legal().length === 0))
        problems.push(`${tag}: final position is not checkmate`);
      if (p.solution.length !== 2 * p.mate - 1)
        problems.push(
          `${tag}: expected ${2 * p.mate - 1} plies for mate in ${p.mate}`,
        );
    }
  }
  console.log(
    problems.length
      ? problems.join("\n")
      : `All ${PUZZLES.length} puzzles verified`,
  );
  return problems;
}
