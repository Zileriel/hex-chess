import { BoardView } from "./board.js";
import { Game } from "../game/game.js";
import { Position, typeOf, colorOf, TYPES } from "../engine/position.js";
import { EngineClient } from "../engine/client.js";
import { botById } from "../engine/levels.js";
import { Analyzer } from "../analysis/analyzer.js";
import {
  gradeMove,
  GRADES,
  winPct,
  moveAccuracy,
  fmtScore,
} from "../analysis/review.js";
import { PIECES } from "../core/pieces.js";
import { store } from "../store/store.js";
import { delta, friendDelta } from "../store/rating.js";
import { play as sfx } from "./sound.js";
import { openDialog, closeDialog } from "./dialog.js";
import { applyTheme } from "./themes.js";

const TEMPLATE = `<section class="play">
  <div class="boardwrap">
    <div class="evalbar" id="eb" data-bottom="w"><div id="ef"></div><span id="et" class="bot"></span></div>
  </div>
  <aside class="panel">
    <div class="who" id="pt"></div>
    <div class="stat">
      <span id="st"></span>
      <span class="nav">
        <button class="ibtn sm" data-a="prev" title="Previous move"><i class="bi bi-chevron-left"></i></button>
        <button class="ibtn sm" data-a="next" title="Next move"><i class="bi bi-chevron-right"></i></button>
      </span>
    </div>
    <div class="moves" id="ml"></div>
    <div class="who" id="pb"></div>
    <div class="tools">
      <button class="tool" data-a="new"><i class="bi bi-plus-lg"></i><span>New game</span></button>
      <button class="tool" data-a="undo"><i class="bi bi-arrow-counterclockwise"></i><span>Undo</span></button>
      <button class="tool" data-a="flip"><i class="bi bi-arrow-down-up"></i><span>Flip</span></button>
    </div>
  </aside>
</section>`;

export function mountPlay(root, params) {
  const mode = params.mode;
  const bot = mode === "bot" ? botById(params.bot) || botById("biscuit") : null;
  let game,
    human = 0,
    view = 0,
    sel = -1,
    targets = [],
    premoves = [];
  let busy = false,
    over = null,
    botTok = 0,
    dead = false,
    listSig = "";

  const cfg = () => store.settings();
  const engine = new EngineClient();
  const analyzer = new Analyzer((ply) => onInfo(ply));
  root.innerHTML = TEMPLATE;
  const q = (s) => root.querySelector(s);
  const board = new BoardView(q(".boardwrap"), { grab, click, drop });

  function start() {
    botTok++;
    engine.cancel();
    human =
      mode === "friend"
        ? 0
        : params.side === "r"
          ? Math.random() < 0.5
            ? 0
            : 1
          : params.side === "b"
            ? 1
            : 0;
    game = new Game();
    view = 0;
    sel = -1;
    targets = [];
    premoves = [];
    busy = false;
    over = null;
    listSig = "";
    analyzer.reset(game);
    board.user.marks.clear();
    board.user.arrows = [];
    board.setFlip(mode === "friend" ? false : human === 1);
    board.setPieces(game.pos.b);
    board.setBadge(-1, null);
    wantInfo();
    render();
    if (mode === "bot" && game.pos.side !== human) think();
  }

  function wantInfo() {
    const s = cfg();
    if (s.live) {
      analyzer.request(game.ply);
      if (game.ply > 0) analyzer.request(game.ply - 1);
    } else if (s.hints && mode === "bot" && game.pos.side === human)
      analyzer.request(game.ply);
  }

  function onInfo(ply) {
    tryGrade(ply);
    tryGrade(ply + 1);
    render();
  }

  function tryGrade(k) {
    if (k < 1 || k > game.ply || game.grades[k - 1]) return;
    const a = analyzer.info(k - 1),
      b = analyzer.info(k);
    if (!a || !b) return;
    game.grades[k - 1] = gradeMove({
      before: a,
      after: b,
      posBefore: game.positionAt(k - 1),
      move: game.moves[k - 1],
      ply: k,
    });
  }

  const canMove = () =>
    !over &&
    view === game.ply &&
    (mode === "friend" || (game.pos.side === human && !busy));

  function premoveTargets(i) {
    const t = Position.from(game.pos.toJSON());
    t.side = human;
    t.ep = -1;
    return t.gen(false).filter((m) => (m & 127) === i);
  }

  function grab(i) {
    if (over || view !== game.ply) return false;
    const p = game.pos,
      c = p.b[i] ? colorOf(p.b[i]) : -1;
    if (c !== (mode === "friend" ? p.side : human)) return false;
    if (canMove()) targets = game.legal().filter((m) => (m & 127) === i);
    else if (cfg().premoves && mode === "bot") targets = premoveTargets(i);
    else return false;
    sel = i;
    render();
    return true;
  }

  function click(i) {
    if (view !== game.ply) return;
    if (sel >= 0 && i >= 0 && targets.some((m) => ((m >> 7) & 127) === i))
      return void commit(sel, i);
    sel = -1;
    targets = [];
    render();
  }

  function drop(f, t) {
    return commit(f, t);
  }

  function commit(f, t) {
    const m = targets.find((x) => (x & 127) === f && ((x >> 7) & 127) === t);
    sel = -1;
    targets = [];
    if (m === undefined) {
      render();
      return false;
    }
    if (canMove()) {
      applyMove(m);
      return true;
    }
    premoves.push({ f, t });
    render();
    return false;
  }

  function applyMove(m) {
    const info = game.play(m);
    const st = game.status();
    view = game.ply;
    if (mode === "friend") board.setFlip(game.pos.side === 1);
    board.setPieces(game.pos.b, m);
    sfx(
      st.over
        ? "end"
        : info.check
          ? "check"
          : info.flag === 3
            ? "castle"
            : info.flag === 4
              ? "promote"
              : info.cap
                ? "capture"
                : "move",
    );
    sel = -1;
    targets = [];
    wantInfo();
    if (st.over) {
      over = st;
      render();
      finish(st);
      return;
    }
    render();
    if (mode === "bot") {
      if (game.pos.side !== human) think();
      else if (premoves.length) setTimeout(runPremove, 160);
    }
  }

  function runPremove() {
    if (dead || over || !premoves.length || game.pos.side !== human) return;
    const p = premoves.shift();
    const m = game
      .legal()
      .find((x) => (x & 127) === p.f && ((x >> 7) & 127) === p.t);
    if (m !== undefined) applyMove(m);
    else {
      premoves = [];
      render();
    }
  }

  async function think() {
    busy = true;
    const tok = ++botTok;
    render();
    const t0 = performance.now();
    const r = await engine.bot(Position.from(game.pos.toJSON()), bot);
    if (tok !== botTok || dead || !r) return;
    await new Promise((res) =>
      setTimeout(res, Math.max(0, 450 - (performance.now() - t0))),
    );
    if (tok !== botTok || dead) return;
    busy = false;
    const legal = game.legal();
    const m = legal.find((x) => x === r.move);
    applyMove(m !== undefined ? m : legal[0]);
  }

  function undo() {
    if (over || game.ply === 0) return;
    botTok++;
    engine.cancel();
    busy = false;
    premoves = [];
    const n = Math.min(
      mode === "friend" ? 1 : game.pos.side === human ? 2 : 1,
      game.ply,
    );
    game.undo(n);
    analyzer.trim(game.ply);
    view = game.ply;
    sel = -1;
    targets = [];
    listSig = "";
    if (mode === "friend") board.setFlip(game.pos.side === 1);
    board.setPieces(game.pos.b);
    wantInfo();
    render();
    if (mode === "bot" && game.pos.side !== human) think();
  }

  function navigate(k) {
    k = Math.max(0, Math.min(game.ply, k));
    if (k === view) return;
    const forward = k === view + 1;
    view = k;
    sel = -1;
    targets = [];
    const p = view === game.ply ? game.pos : game.positionAt(view);
    board.setPieces(p.b, forward ? game.moves[k - 1] : 0);
    if (cfg().live) {
      analyzer.request(view);
      if (view > 0) analyzer.request(view - 1);
    }
    render();
  }

  function finish(st) {
    store.addGame();
    const before = store.get().rating;
    let d;
    if (mode === "bot")
      d = delta(
        before,
        bot.elo,
        st.winner === null ? 0.5 : st.winner === human ? 1 : 0,
      );
    else d = friendDelta(st.winner === null ? 0.5 : 1);
    const after = store.addRating(d);
    setTimeout(() => {
      if (dead) return;
      openDialog(
        `<h2>${st.text}</h2><p class="desc">Rating ${before} → ${after} (${d >= 0 ? "+" : ""}${after - before})</p><div class="actions"><button class="btn" data-a="review">Review</button><button class="btn primary" data-a="again">Play again</button></div>`,
        (a) => {
          closeDialog();
          if (a === "again") start();
        },
      );
    }, 700);
  }

  function askNew() {
    openDialog(
      `<h2>New game</h2><div class="stack"><button class="btn primary" data-a="rematch"><i class="bi bi-arrow-repeat"></i> Rematch</button>${mode === "bot" ? '<button class="btn" data-a="opp"><i class="bi bi-robot"></i> Change opponent</button>' : ""}<button class="btn" data-a="home"><i class="bi bi-house"></i> Home</button></div>`,
      (a) => {
        closeDialog();
        if (a === "rematch") start();
        else if (a === "opp") location.hash = "#/bots";
        else if (a === "home") location.hash = "#/";
      },
    );
  }

  function accuracy(c) {
    const gs = game.grades.filter((g, i) => g && (i & 1) === c);
    return gs.length
      ? Math.round(gs.reduce((s, g) => s + moveAccuracy(g.loss), 0) / gs.length)
      : null;
  }

  function rowHtml(c, p) {
    const isBot = mode === "bot" && c !== human;
    const label =
      mode === "friend" ? (c ? "Black" : "White") : isBot ? bot.name : "You";
    const sub =
      mode === "friend"
        ? "Local player"
        : isBot
          ? `Rated ${bot.elo}`
          : `Rating ${store.get().rating}`;
    const av = isBot
      ? `<span class="av">${bot.avatar}</span>`
      : mode === "friend"
        ? `<span class="av"><i class="bi bi-circle-fill" style="color:${c ? "#2a2e35" : "#f3f1ea"}"></i></span>`
        : '<span class="av"><i class="bi bi-person-fill"></i></span>';
    let caps = "";
    game.captures.slice(0, view).forEach((cp, k) => {
      if (cp && (k & 1) === c) caps += PIECES[TYPES[typeOf(cp)]].glyph;
    });
    const acc = cfg().live ? accuracy(c) : null;
    const on = !over && view === game.ply && p.side === c;
    return `${av}<div class="nm"><b>${label}</b><small>${sub}</small></div><span class="caps">${caps}</span>${acc !== null ? `<span class="acc" title="Accuracy">${acc}%</span>` : ""}<span class="turn ${on ? "on" : ""}"></span>`;
  }

  function renderMoves() {
    const sig =
      game.ply +
      ":" +
      view +
      ":" +
      game.grades.filter(Boolean).length +
      ":" +
      cfg().live;
    if (sig === listSig) return;
    listSig = sig;
    const ml = q("#ml");
    let h = "";
    game.sans.forEach((s, i) => {
      if (i % 2 === 0) h += `<span class="no">${i / 2 + 1}</span>`;
      const g =
        cfg().live && game.grades[i] ? GRADES[game.grades[i].grade] : null;
      h += `<button class="mv${view === i + 1 ? " cur" : ""}" data-p="${i + 1}">${g ? `<i class="bi ${g.icon}" style="color:${g.color}"></i>` : ""}${s}</button>`;
    });
    if (game.sans.length % 2) h += "<span></span>";
    ml.innerHTML = h;
    const cur = ml.querySelector(".cur");
    ml.scrollTop = cur ? cur.offsetTop - ml.clientHeight / 2 : ml.scrollHeight;
  }

  function updateEval() {
    const bar = q("#eb"),
      on = cfg().live;
    bar.hidden = !on;
    if (!on) return;
    const bottom = board.flip ? 1 : 0;
    bar.dataset.bottom = bottom ? "b" : "w";
    const info = analyzer.info(view);
    if (!info) return;
    const w = winPct(info.score),
      pct = bottom ? 100 - w : w;
    q("#ef").style.height = pct.toFixed(1) + "%";
    const t = q("#et");
    t.textContent = fmtScore(info.score);
    t.className = info.score >= 0 === (bottom === 0) ? "bot" : "top";
  }

  function hintArrows(p) {
    if (
      !cfg().hints ||
      mode !== "bot" ||
      view !== game.ply ||
      over ||
      p.side !== human
    )
      return [];
    const info = analyzer.info(view);
    return info
      ? info.lines
          .slice(0, 3)
          .map((l, r) => ({ f: l.move & 127, t: (l.move >> 7) & 127, rank: r }))
      : [];
  }

  function render() {
    if (dead) return;
    const p = view === game.ply ? game.pos : game.positionAt(view);
    const lm = view > 0 ? game.moves[view - 1] : 0;
    const live = view === game.ply;
    const tg =
      cfg().legal && live
        ? targets.map((m) => {
            const to = (m >> 7) & 127;
            return { to, cap: !!game.pos.b[to] || m >> 14 === 2 };
          })
        : [];
    board.setOverlay({
      last: lm ? [lm & 127, (lm >> 7) & 127] : null,
      sel: live ? sel : -1,
      check: p.inCheck() ? p.k[p.side] : -1,
      targets: tg,
      pre: premoves,
      hints: hintArrows(p),
    });
    const g = cfg().live && view > 0 ? game.grades[view - 1] : null;
    board.setBadge(g ? (lm >> 7) & 127 : -1, g ? g.grade : null);
    const bottom = board.flip ? 1 : 0;
    q("#pt").innerHTML = rowHtml(bottom ^ 1, p);
    q("#pb").innerHTML = rowHtml(bottom, p);
    q("#st").textContent = !live
      ? `Move ${view} of ${game.ply}`
      : over
        ? over.text
        : mode === "friend"
          ? `${p.side ? "Black" : "White"} to move${p.inCheck() ? " — check" : ""}`
          : p.side === human
            ? "Your move" + (p.inCheck() ? " — check" : "")
            : `${bot.name} is thinking…`;
    renderMoves();
    updateEval();
  }

  root.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]"),
      m = e.target.closest("[data-p]");
    if (m) return navigate(+m.dataset.p);
    if (!a) return;
    const act = a.dataset.a;
    if (act === "new") askNew();
    else if (act === "undo") undo();
    else if (act === "prev") navigate(view - 1);
    else if (act === "next") navigate(view + 1);
    else if (act === "flip") {
      board.setFlip(!board.flip);
      render();
    }
  });

  const key = (e) => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || ""))
      return;
    if (document.getElementById("dlg").open) return;
    if (e.key === "ArrowLeft") navigate(view - 1);
    else if (e.key === "ArrowRight") navigate(view + 1);
    else if (e.key === "Home") navigate(0);
    else if (e.key === "End") navigate(game.ply);
  };
  window.addEventListener("keydown", key);

  const unsub = store.subscribe(() => {
    applyTheme(cfg().theme);
    if (board.coords !== cfg().coords) board.setCoords(cfg().coords);
    if (!game) return;
    listSig = "";
    wantInfo();
    render();
  });

  board.setCoords(cfg().coords);
  start();

  return () => {
    dead = true;
    botTok++;
    engine.dispose();
    analyzer.dispose();
    unsub();
    board.destroy();
    window.removeEventListener("keydown", key);
  };
}
