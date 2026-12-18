import { BoardView } from "./board.js";
import { PUZZLES } from "../puzzles/puzzles.js";
import { positionFrom } from "../engine/setup.js";
import { EngineClient } from "../engine/client.js";
import { MATE } from "../engine/search.js";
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
        `<a class="prow" href="#/puzzle/${p.id}"><span class="pid">${i + 1}</span><span class="ptitle">${p.side ? "Black" : "White"} to move</span><span class="pr">${p.rating}</span>${solved.includes(p.id) ? '<i class="bi bi-check-circle-fill ok"></i>' : '<i class="bi bi-circle"></i>'}</a>`,
    ).join("")}</div>
  </section>`;
  return () => {};
}

export function mountPuzzle(root, params) {
  const idx = Math.max(
    0,
    PUZZLES.findIndex((p) => p.id === +params.id),
  );
  const pz = PUZZLES[idx],
    nextPz = PUZZLES[idx + 1];
  const human = pz.side;
  const engine = new EngineClient();
  let pos,
    info,
    busy = true,
    done = false,
    penalized = false,
    hinted = false;
  let count = 0,
    need = 2,
    sel = -1,
    targets = [],
    last = null,
    hint = null,
    dead = false;

  root.innerHTML = `<section class="play">
    <div class="boardwrap"></div>
    <aside class="panel puz">
      <div class="phead">
        <a class="back" href="#/puzzles"><i class="bi bi-arrow-left"></i> All puzzles</a>
        <h2>Puzzle ${idx + 1}</h2>
        <div class="chips"><span class="chip">Rating ${pz.rating}</span><span class="chip" id="theme">…</span></div>
      </div>
      <div class="msg" id="msg"></div>
      <div class="tools">
        <button class="tool" data-a="hint"><i class="bi bi-lightbulb"></i><span>Hint</span></button>
        <button class="tool" data-a="retry"><i class="bi bi-arrow-repeat"></i><span>Retry</span></button>
        <button class="tool" data-a="next" ${nextPz ? "" : "disabled"}><i class="bi bi-skip-forward-fill"></i><span>Next</span></button>
      </div>
    </aside>
  </section>`;
  const q = (s) => root.querySelector(s);
  const board = new BoardView(q(".boardwrap"), { grab, click, drop });
  const mv = (s) => (human ? -s : s);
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
            return { to, cap: !!pos.b[to] || m >> 14 === 2 };
          })
        : [],
      hints: hint ? [hint] : [],
    });
  }

  async function load() {
    engine.cancel();
    pos = positionFrom(pz);
    done = false;
    hinted = false;
    count = 0;
    sel = -1;
    targets = [];
    last = null;
    hint = null;
    busy = true;
    board.setFlip(human === 1);
    board.setPieces(pos.b);
    board.setBadge(-1, null);
    paint();
    say("Analyzing…");
    info = await engine.analyze(pos, { depth: 7, time: 1400, multi: 14 });
    if (dead || !info || !info.lines.length) return;
    const best = mv(info.lines[0].score),
      mate = best >= MATE - 100;
    need = mate ? Math.ceil((MATE - best) / 2) : 2;
    q("#theme").textContent = mate ? `Mate in ${need}` : "Win material";
    busy = false;
    say(`${human ? "Black" : "White"} to move. Find the best move.`);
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
    if (ok) follow();
    else paint();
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
    const line = info.lines.find((l) => l.move === m),
      best = mv(info.lines[0].score);
    const good =
      line &&
      (mv(line.score) >= best - 70 ||
        (best >= MATE - 100 && mv(line.score) >= MATE - 100));
    if (!good) {
      sfx("wrong");
      if (!penalized && !store.get().solved.includes(pz.id)) {
        penalized = true;
        store.addRating(delta(store.get().rating, pz.rating, 0, 24));
      }
      say("Not the best move. Try again.", "bad");
      return false;
    }
    hint = null;
    put(m);
    count++;
    return true;
  }

  async function follow() {
    if (!pos.legal().length || count >= need) return win();
    busy = true;
    say("Opponent replies…");
    const r = await engine.analyze(pos, { depth: 6, time: 700 });
    if (dead || !r || !r.move) return;
    put(r.move);
    info = await engine.analyze(pos, { depth: 7, time: 1400, multi: 14 });
    if (dead || !info) return;
    busy = false;
    say("Your move.");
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
    if (a.dataset.a === "retry") load();
    else if (a.dataset.a === "next" && nextPz)
      location.hash = "#/puzzle/" + nextPz.id;
    else if (a.dataset.a === "hint" && info && !busy && !done) {
      const b = info.lines[0].move;
      hint = { f: b & 127, t: (b >> 7) & 127, rank: 0 };
      hinted = true;
      paint();
    }
  });

  board.setCoords(store.settings().coords);
  load();

  return () => {
    dead = true;
    engine.dispose();
    board.destroy();
  };
}
