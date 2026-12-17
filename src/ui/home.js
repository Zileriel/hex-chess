import { store } from "../store/store.js";
import { PUZZLES } from "../puzzles/puzzles.js";

export function mountHome(root) {
  const d = store.get();
  root.innerHTML = `<section class="home">
    <div class="hero">
      <div><h1>Hexchess</h1><p>Chess on a 91-hex board.</p></div>
      <div class="rating"><span>Your rating</span><b>${d.rating}</b></div>
    </div>
    <div class="modes">
      <a class="mode" href="#/bots"><i class="bi bi-robot"></i><b>Play vs bots</b><span>Seven opponents from 400 to 2200.</span></a>
      <a class="mode" href="#/play/friend"><i class="bi bi-people-fill"></i><b>Play a friend</b><span>Two players on this device.</span></a>
      <div class="mode off"><i class="bi bi-globe2"></i><b>Play online</b><span>Coming soon.</span><em>Soon</em></div>
      <a class="mode" href="#/puzzles"><i class="bi bi-puzzle-fill"></i><b>Puzzles</b><span>${d.solved.length} of ${PUZZLES.length} solved.</span></a>
    </div>
  </section>`;
  return () => {};
}
