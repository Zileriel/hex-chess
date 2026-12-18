import { PUZZLES } from "./puzzles.js";
import { positionFrom } from "../engine/setup.js";
import { name } from "../core/board.js";

const label = (m) => name(m & 127) + "-" + name((m >> 7) & 127);

export function verifyPuzzles() {
  const problems = [];
  for (const p of PUZZLES) {
    const pos = positionFrom(p);
    if (pos.inCheck())
      problems.push(`#${p.id} ${p.name}: side to move starts in check`);
    let ok = true;
    for (let i = 0; i < p.solution.length && ok; i++) {
      const m = pos.legal().find((x) => label(x) === p.solution[i]);
      if (m === undefined) {
        problems.push(
          `#${p.id} ${p.name}: step ${i + 1} (${p.solution[i]}) is not legal`,
        );
        ok = false;
      } else pos.make(m);
    }
    if (ok && !(pos.inCheck() && pos.legal().length === 0))
      problems.push(`#${p.id} ${p.name}: final position is not checkmate`);
    if (p.solution.length % 2 === 0)
      problems.push(`#${p.id} ${p.name}: solution must end on a player move`);
  }
  console.log(
    problems.length
      ? problems.join("\n")
      : `All ${PUZZLES.length} puzzles verified`,
  );
  return problems;
}
