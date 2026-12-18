import { BoardView } from "./board.js";
import { PUZZLES } from "../puzzles/puzzles.js";
import { positionFrom } from "../engine/setup.js";
import { index } from "../core/board.js";
import { store } from "../store/store.js";
import { delta } from "../store/rating.js";
import { colorOf } from "../engine/position.js";
import { play as sfx } from "./sound.js";

export function mountPuzzleList(root) {
  const solved = store.get().solved;
  root.innerHTML = `<section class="page">
    <a class="back" href="#/"><i class="bi bi-arrow-left"></i> Home</a>
    <h1>Puzzles</h1>
    <div class="plist">${PUZZLES.map(
      (p, i) =>
        `<a class="prow" href="#/puzzle/${p.id}"><span class="pid">${i + 1}</span><span class="ptitle">${p.name}</span><span class="pr">${p.rating}</span>${solved.includes(p.id) ? '<i class="bi bi-check-circle-fill ok"></i>' : '<i class="bi bi-circle"></i>'}</a>`,
    ).join("")}</div>
  </section>`;
  return () => {};
}

export function mountPuzzle(root, params) {
  const idx = Math.max(
    0,
    PUZZLES.findIndex((p) => p.id === +params.id),
  );

  const pz = PUZZLES[idx];
  const nextPz = PUZZLES[idx + 1];
  const human = pz.side;
  const [expectedFrom, expectedTo] = pz.solution[0].split("-").map(index);

  let pos,
    busy = true,
    done = false,
    penalized = false,
    hinted = false;

  let sel = -1,
    targets = [],
    last = null,
    hint = null;

  root.innerHTML = `<section class="play">
    <div class="boardwrap"></div>
    <aside class="panel puz">
      <div class="phead">
        <a class="back" href="#/puzzles"><i class="bi bi-arrow-left"></i> All puzzles</a>
        <h2>Puzzle ${idx + 1}</h2>
        <div class="chips">
          <span class="chip">Rating ${pz.rating}</span>
          <span class="chip" id="theme">${pz.theme}</span>
        </div>
      </div>
      <div class="msg" id="msg"></div>
      <div class="tools">
        <button class="tool" data-a="hint">
          <i class="bi bi-lightbulb"></i><span>Hint</span>
        </button>
        <button class="tool" data-a="retry">
          <i class="bi bi-arrow-repeat"></i><span>Retry</span>
        </button>
        <button class="tool" data-a="next" ${nextPz ? "" : "disabled"}>
          <i class="bi bi-skip-forward-fill"></i><span>Next</span>
        </button>
      </div>
    </aside>
  </section>`;

  const q = (s) => root.querySelector(s);
  const board = new BoardView(q(".boardwrap"), { grab, click, drop });

  const say = (t, cls = "") => {
    const m = q("#msg");
    m.textContent = t;
    m.className = "msg " + cls;
  };

  function paint() {
    board.setOverlay({
      last,
      sel,
      check: pos.inCheck() ? pos.k[pos.side] : -1,
      targets: store.settings().legal
        ? targets.map((m) => {
            const to = (m >> 7) & 127;
            return {
              to,
              cap: !!pos.b[to] || m >> 14 === 2,
            };
          })
        : [],
      hints: hint ? [hint] : [],
    });
  }

  function load() {
    pos = positionFrom(pz);

    done = false;
    hinted = false;
    sel = -1;
    targets = [];
    last = null;
    hint = null;
    busy = false;

    board.setFlip(human === 1);
    board.setPieces(pos.b);
    board.setBadges([]);
    paint();

    say(`${human ? "Black" : "White"} to move. Find the winning capture.`);
  }

  function grab(i) {
    if (busy || done || !pos.b[i] || colorOf(pos.b[i]) !== human) return false;

    targets = pos.legal().filter((m) => (m & 127) === i);
    sel = i;
    paint();

    return true;
  }

  function click(i) {
    if (sel >= 0 && targets.some((m) => ((m >> 7) & 127) === i))
      return void commit(sel, i);

    sel = -1;
    targets = [];
    paint();
  }

  function drop(f, t) {
    return commit(f, t);
  }

  function commit(f, t) {
    const m = targets.find((x) => (x & 127) === f && ((x >> 7) & 127) === t);

    sel = -1;
    targets = [];

    if (m === undefined || busy || done) {
      paint();
      return false;
    }

    const ok = judge(m);

    if (!ok) paint();

    return ok;
  }

  function put(m) {
    pos.make(m);

    last = [m & 127, (m >> 7) & 127];

    board.setPieces(pos.b, m);
    sfx(pos.inCheck() ? "check" : "move");

    paint();
  }

  function judge(m) {
    const from = m & 127;
    const to = (m >> 7) & 127;

    const correct = from === expectedFrom && to === expectedTo;

    if (!correct) {
      sfx("wrong");

      if (!penalized && !store.get().solved.includes(pz.id)) {
        penalized = true;
        store.addRating(delta(store.get().rating, pz.rating, 0, 24));
      }

      say("Not the intended move. Try again.", "bad");
      return false;
    }

    hint = null;
    put(m);
    win();

    return true;
  }

  function win() {
    done = true;
    busy = false;

    const first = !store.get().solved.includes(pz.id);
    store.markSolved(pz.id);

    let txt = "Solved!";

    if (first && !hinted) {
      const d = delta(store.get().rating, pz.rating, 1, 24);
      txt += ` Rating +${d} → ${store.addRating(d)}`;
    }

    say(txt, "ok");
    sfx("correct");
  }

  root.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]");
    if (!a) return;

    if (a.dataset.a === "retry") {
      load();
    } else if (a.dataset.a === "next" && nextPz) {
      location.hash = "#/puzzle/" + nextPz.id;
    } else if (a.dataset.a === "hint" && !busy && !done) {
      hint = {
        f: expectedFrom,
        t: expectedTo,
        rank: 0,
      };

      hinted = true;
      paint();
    }
  });

  board.setCoords(store.settings().coords);
  load();

  return () => {
    board.destroy();
  };
}
