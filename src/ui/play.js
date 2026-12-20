import { BoardView } from "./board.js";
import { Game } from "../game/game.js";
import { Position, typeOf, colorOf, TYPES } from "../engine/position.js";
import { premoveMoves } from "../engine/premove.js";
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
import { spriteUrl } from "./sprites.js";

const TIME = 10 * 60 * 1000;
const STAT_KEYS = [
  "brilliant",
  "great",
  "best",
  "excellent",
  "good",
  "inaccuracy",
  "mistake",
  "blunder",
];

const TEMPLATE = `<section class="play">
  <div class="boardwrap">
    <div class="evalcol" id="eb">
      <div class="evalbar" id="ebar" data-bottom="w"><div id="ef"></div></div>
      <div class="evallab"><span id="et" class="bot"></span></div>
    </div>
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
      <button class="tool" data-a="resign"><i class="bi bi-flag"></i><span>Resign</span></button>
    </div>
  </aside>
</section>`;

const fmtClock = (ms) => {
  ms = Math.max(0, ms);
  const s = Math.floor(ms / 1000);
  if (ms < 10000) return `0:0${s}.${Math.floor((ms % 1000) / 100)}`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const pts = (code) => Number(String(PIECES[TYPES[typeOf(code)]].value)[0]);

function material(p) {
  const m = [0, 0];
  for (let i = 0; i < p.b.length; i++)
    if (p.b[i]) m[colorOf(p.b[i])] += pts(p.b[i]);
  return m;
}

export function mountPlay(root, params) {
  const mode = params.mode;
  const bot = mode === "bot" ? botById(params.bot) || botById("biscuit") : null;
  let game;
  let human = 0;
  let view = 0;
  let sel = -1;
  let targets = [];
  let premoves = [];
  let busy = false;
  let over = null;
  let botTok = 0;
  let dead = false;
  let listSig = "";
  let hintLines = null;
  let hintDepth = 0;
  let hintSig = "";
  let hintPosSig = "";
  let hintTok = 0;
  let evalLive = null;
  let evalKey = "";
  let evalTok = 0;
  let sb = null;
  let anaLast = null;
  let clock = [TIME, TIME];
  let runSide = -1;
  let tickAt = 0;

  const fired = new Set();
  const cfg = () => store.settings();
  const engine = new EngineClient();
  const analyzer = new Analyzer((ply) => onInfo(ply));
  const hintEngine = new EngineClient();
  const evalEngine = new EngineClient();
  root.innerHTML = TEMPLATE;
  const q = (s) => root.querySelector(s);
  const board = new BoardView(q(".boardwrap"), { grab, click, drop });

  const curSig = () =>
    sb ? "s:" + sb.ply + ":" + sb.pos.h : "g:" + game.hashes[view];
  const viewPosition = () =>
    sb ? sb.pos : view === game.ply ? game.pos : game.positionAt(view);

  // ---------- clocks ----------
  const clockNow = (c) =>
    clock[c] - (runSide === c ? performance.now() - tickAt : 0);

  function syncClock() {
    const now = performance.now();
    if (runSide >= 0)
      clock[runSide] = Math.max(0, clock[runSide] - (now - tickAt));
    tickAt = now;
    runSide = !over && game && game.ply >= 1 ? game.pos.side : -1;
  }

  function tickClocks() {
    if (dead || !game) return;
    if (runSide >= 0 && !over && clockNow(runSide) <= 0) {
      const s = runSide;
      clock[s] = 0;
      endGame({
        over: true,
        winner: s ^ 1,
        by: "Timeout",
        text: `${s ? "Black" : "White"} ran out of time`,
      });
      return;
    }
    root.querySelectorAll(".clk").forEach((el) => {
      const c = +el.dataset.c,
        t = clockNow(c);
      el.textContent = fmtClock(t);
      el.classList.toggle("low", t < 30000);
      el.classList.toggle("on", runSide === c);
    });
  }
  const clockTimer = setInterval(tickClocks, 100);

  // ---------- game flow ----------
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
    sb = null;
    anaLast = null;
    evalLive = null;
    evalKey = "";
    hintPosSig = "";
    listSig = "";
    hintSig = "";
    clock = [TIME, TIME];
    runSide = -1;
    tickAt = performance.now();
    fired.clear();
    analyzer.reset(game);
    board.clearFx();
    board.user.marks.clear();
    board.user.arrows = [];
    board.setFlip(mode === "friend" ? false : human === 1);
    board.setPieces(game.pos.b);
    board.setBadges([]);
    syncClock();
    wantInfo();
    render();
    if (mode === "bot" && game.pos.side !== human) think();
    sfx("start");
  }

  function wantInfo() {
    const s = cfg();
    if (s.live) {
      analyzer.request(game.ply);
      if (game.ply > 0) analyzer.request(game.ply - 1);
    }
    syncHints();
    syncEval();
  }

  function syncHints() {
    const review = !!over;
    const p = review ? viewPosition() : game.pos;
    const want =
      cfg().hints &&
      !dead &&
      (review || (mode === "bot" && game.pos.side === human)) &&
      p.legal().length > 0;
    const posSig = review ? curSig() : "g:" + game.hashes[game.ply];
    const sig = want ? (review ? "r:" : "l:") + posSig : "";
    if (sig === hintSig) return;
    hintSig = sig;
    hintPosSig = want ? posSig : "";
    hintLines = null;
    hintDepth = 0;
    const tok = ++hintTok;
    hintEngine.cancel();
    if (!want) return;
    hintEngine.analyze(
      Position.from(p.toJSON()),
      { depth: 40, time: 120000, multi: 3, stream: true },
      (m) => {
        if (tok !== hintTok || dead) return;
        hintLines = m.lines;
        hintDepth = m.depth;

        if (m.lines.length)
          evalLive = { sig: posSig, score: m.lines[0].score, depth: m.depth };

        render();
      },
    );
  }

  function syncEval() {
    const sig = curSig();
    const want = cfg().live && !dead && !(busy && !over) && hintPosSig !== sig;
    const key = want ? sig : "";
    if (key === evalKey) return;
    evalKey = key;
    const tok = ++evalTok;
    evalEngine.cancel();
    if (!want) return;
    evalEngine.analyze(
      Position.from(viewPosition().toJSON()),
      { depth: 40, time: 60000, multi: 1, stream: true },
      (m) => {
        if (tok !== evalTok || dead || !m.lines.length) return;
        evalLive = { sig, score: m.lines[0].score, depth: m.depth };
        updateEval();
      },
    );
  }

  function onInfo(ply) {
    tryGrade(ply);
    tryGrade(ply + 1);
    const el = document.getElementById("ostats");
    if (el && over) el.innerHTML = statCards();
    render();
  }

  function celebrate(k, grade) {
    if (
      !cfg().live ||
      dead ||
      fired.has(k) ||
      view !== game.ply ||
      k < game.ply - 1
    )
      return;
    fired.add(k);
    if (grade === "brilliant") {
      board.brilliant(k === game.ply ? game.moves[k - 1] : 0);
      sfx("notify");
    } else if (grade === "blunder") {
      board.blunder();
      sfx("illegal");
    }
  }

  function tryGrade(k) {
    if (k < 1 || k > game.ply || game.grades[k - 1]) return;
    const a = analyzer.info(k - 1),
      b = analyzer.info(k);
    if (!a || !b) return;
    const g = gradeMove({
      before: a,
      after: b,
      posBefore: game.positionAt(k - 1),
      move: game.moves[k - 1],
      ply: k,
    });
    game.grades[k - 1] = g;
    celebrate(k, g.grade);
  }

  const canMove = () =>
    !over &&
    view === game.ply &&
    (mode === "friend" || (game.pos.side === human && !busy));

  function grab(i) {
    if (over) {
      const p = viewPosition();
      if (!p.b[i] || colorOf(p.b[i]) !== p.side) return false;
      targets = p.legal().filter((m) => (m & 127) === i);
      sel = i;
      render();
      return true;
    }

    if (view !== game.ply) return false;

    const p = game.pos,
      c = p.b[i] ? colorOf(p.b[i]) : -1;
    if (c !== (mode === "friend" ? p.side : human)) return false;
    if (canMove()) targets = game.legal().filter((m) => (m & 127) === i);
    else if (cfg().premoves && mode === "bot")
      targets = premoveMoves(p.b, i, human);
    else return false;
    sel = i;
    render();
    return true;
  }

  function click(i) {
    if (!over && view !== game.ply) return;
    if (sel >= 0 && i >= 0 && targets.some((m) => ((m >> 7) & 127) === i))
      return void commit(sel, i);
    sel = -1;
    targets = [];
    if (!canMove() && premoves.length) premoves = [];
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
    if (over) {
      anaMove(m);
      return true;
    }
    if (canMove()) {
      applyMove(m);
      return true;
    }
    sfx("premove");
    premoves.push({ f, t });
    render();
    return false;
  }

  const moveSound = (info) =>
    info.check
      ? "check"
      : info.flag === 3
        ? "castle"
        : info.flag === 4
          ? "promote"
          : info.cap
            ? "capture"
            : "move";

  function anaMove(m) {
    if (!sb) sb = new Game(Position.from(viewPosition().toJSON()));
    const info = sb.play(m);
    anaLast = [m & 127, (m >> 7) & 127];
    board.setPieces(sb.pos.b, m);
    board.moveFx(m, !!info.cap, info.check ? sb.pos.k[sb.pos.side] : -1);
    sfx(moveSound(info));
    sel = -1;
    targets = [];
    syncHints();
    syncEval();
    render();
  }

  function applyMove(m) {
    const info = game.play(m);
    const st = game.status();
    view = game.ply;
    if (mode === "friend") board.setFlip(game.pos.side === 1);
    board.setPieces(game.pos.b, m);
    board.moveFx(m, !!info.cap, info.check ? game.pos.k[game.pos.side] : -1);
    sfx(moveSound(info));
    sel = -1;
    targets = [];
    if (st.over) over = st;
    syncClock();
    wantInfo();
    if (st.over) {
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

  function endGame(st) {
    if (over) return;
    over = st;
    botTok++;
    engine.cancel();
    busy = false;
    premoves = [];
    sel = -1;
    targets = [];
    syncClock();
    wantInfo();
    render();
    finish(st);
  }

  function askResign() {
    if (over) return;
    openDialog(
      `<h2>Resign game?</h2><p class="desc">This counts as a loss.</p><div class="actions"><button class="btn" data-a="no">Cancel</button><button class="btn primary" data-a="yes">Resign</button></div>`,
      (a) => {
        closeDialog();
        if (a !== "yes" || over) return;
        const loser = mode === "bot" ? human : game.pos.side;
        endGame({
          over: true,
          winner: loser ^ 1,
          by: "Resignation",
          text: `${loser ? "Black" : "White"} resigned`,
        });
      },
    );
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
    syncEval();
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
    if (over) {
      if (sb && sb.ply > 0) {
        sb.undo(1);
        anaLast = null;
        sel = -1;
        targets = [];
        board.setPieces(sb.pos.b);
        syncHints();
        syncEval();
        render();
      }
      return;
    }
    if (game.ply === 0) return;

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
    fired.clear();
    board.clearFx();
    view = game.ply;
    sel = -1;
    targets = [];
    listSig = "";
    if (mode === "friend") board.setFlip(game.pos.side === 1);
    board.setPieces(game.pos.b);
    syncClock();
    wantInfo();
    render();
    if (mode === "bot" && game.pos.side !== human) think();
  }

  function navigate(k) {
    k = Math.max(0, Math.min(game.ply, k));
    const wasSb = !!sb;
    if (wasSb) {
      sb = null;
      anaLast = null;
    }
    if (k === view && !wasSb) return;
    const forward = !wasSb && k === view + 1;
    view = k;
    sel = -1;
    targets = [];
    const p = view === game.ply ? game.pos : game.positionAt(view);
    board.setPieces(p.b, forward ? game.moves[k - 1] : 0);
    if (cfg().live) {
      analyzer.request(view);
      if (view > 0) analyzer.request(view - 1);
    }
    syncHints();
    syncEval();
    render();
  }

  function reviewGame() {
    if (!cfg().live) store.setSetting("live", true);
    for (let k = 0; k <= game.ply; k++) analyzer.request(k);
    navigate(0);
  }

  // ---------- game over ----------
  function statCards() {
    const cnt = {};
    game.grades.forEach((g, i) => {
      if (!g || (mode === "bot" && (i & 1) !== human)) return;
      cnt[g.grade] = (cnt[g.grade] || 0) + 1;
    });
    const top = STAT_KEYS.filter((k) => cnt[k])
      .sort((a, b) => cnt[b] - cnt[a])
      .slice(0, 3);
    for (const k of ["best", "good", "blunder", "excellent", "mistake"])
      if (top.length < 3 && !top.includes(k)) top.push(k);
    return top
      .map((k) => {
        const g = GRADES[k];
        return `<div class="stat-card"><span class="sc-ic" style="background:${g.color}"><i class="bi ${g.icon}"></i></span><b>${cnt[k] || 0}</b><small>${g.label}</small></div>`;
      })
      .join("");
  }

  function finish(st) {
    const result =
      st.winner === null
        ? "end"
        : mode === "bot"
          ? st.winner === human
            ? "win"
            : "lose"
          : "win";
    setTimeout(() => sfx(result), 350);

    store.addGame();
    const before = store.get().rating;
    let line;
    if (mode === "bot") {
      const won = st.winner === human;
      if (won && !store.isRated("bots", bot.id)) {
        const after = store.settle("bots", bot.id, delta(before, bot.elo, 1));
        line = `Rating ${before} → ${after} (+${after - before})`;
      } else if (won)
        line = "Rating unchanged. You already earned rating from this bot.";
      else line = "Rating unchanged";
    } else {
      const d = friendDelta(st.winner === null ? 0.5 : 1);
      const after = store.addRating(d);
      line = `Rating ${before} → ${after} (+${after - before})`;
    }
    const title =
      st.winner === null ? "Draw" : `${st.winner ? "Black" : "White"} Won`;
    setTimeout(() => {
      if (dead) return;
      openDialog(
        `<div class="govr"><h2 class="ov-title">${title}</h2><p class="ov-sub">By ${st.by}</p>
          <div class="ov-stats" id="ostats">${statCards()}</div>
          <p class="ov-line">${line}</p>
          <button class="btn primary wide" data-a="review"><i class="bi bi-search"></i> Game Review</button>
          <div class="ov-row"><button class="btn" data-a="newgame">New game</button><button class="btn" data-a="rematch">Rematch</button></div></div>`,
        (a) => {
          closeDialog();
          if (a === "review") reviewGame();
          else if (a === "rematch") start();
          else if (a === "newgame")
            location.hash = mode === "bot" ? "#/bots" : "#/";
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

  // ---------- rendering ----------
  function accuracy(c) {
    const gs = game.grades.filter((g, i) => g && (i & 1) === c);
    return gs.length
      ? Math.round(gs.reduce((s, g) => s + moveAccuracy(g.loss), 0) / gs.length)
      : null;
  }

  function rowHtml(c, p) {
    const isBot = mode === "bot" && c !== human;
    const title =
      mode === "friend"
        ? c
          ? "Black"
          : "White"
        : isBot
          ? `${bot.name} (${bot.elo})`
          : `You (${store.get().rating})`;
    const av = isBot
      ? `<span class="av"><img src="${bot.avatar}" alt="${bot.name}" /></span>`
      : mode === "friend"
        ? `<span class="av"><i class="bi bi-circle-fill" style="color:${c ? "#2a2e35" : "#f3f1ea"}"></i></span>`
        : '<span class="av"><i class="bi bi-person-fill"></i></span>';
    const got = [];
    game.captures.slice(0, view).forEach((cp, k) => {
      if (cp && (k & 1) === c) got.push(cp);
    });
    if (sb)
      sb.captures.forEach((cp, k) => {
        if (cp && (sb.snaps[0].side ^ (k & 1)) === c) got.push(cp);
      });
    got.sort((a, b) => pts(b) - pts(a));
    const m = material(p),
      adv = m[c] - m[c ^ 1];
    const caps =
      got
        .map(
          (cp) =>
            `<img class="cap" src="${spriteUrl(TYPES[typeOf(cp)], colorOf(cp))}" alt="">`,
        )
        .join("") + (adv > 0 ? `<span class="adv">+${adv}</span>` : "");
    const acc = cfg().live ? accuracy(c) : null;
    const on = !over && view === game.ply && p.side === c;
    const t = clockNow(c);
    return `${av}<div class="nm"><b>${title}</b><div class="caps">${caps}</div></div>${acc !== null ? `<span class="acc" title="Accuracy">${acc}%</span>` : ""}<span class="clk${runSide === c ? " on" : ""}${t < 30000 ? " low" : ""}" data-c="${c}">${fmtClock(t)}</span><span class="turn ${on ? "on" : ""}"></span>`;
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
    const col = q("#eb"),
      on = cfg().live;
    col.hidden = !on;
    if (!on) return;
    const bottom = board.flip ? 1 : 0;
    q("#ebar").dataset.bottom = bottom ? "b" : "w";
    const info =
      evalLive && evalLive.sig === curSig()
        ? evalLive
        : sb
          ? null
          : analyzer.info(view);
    if (!info) return;
    const w = winPct(info.score),
      pct = bottom ? 100 - w : w;
    q("#ef").style.height = pct.toFixed(1) + "%";
    const t = q("#et");
    t.textContent = fmtScore(info.score);
    t.title = info.depth ? "Depth " + info.depth : "";
    t.className = info.score >= 0 === (bottom === 0) ? "bot" : "top";
  }

  function hintArrows(p) {
    if (!cfg().hints) return [];
    if (!over && (mode !== "bot" || view !== game.ply || p.side !== human))
      return [];
    return (hintLines || [])
      .slice(0, 3)
      .map((l, r) => ({ f: l.move & 127, t: (l.move >> 7) & 127, rank: r }));
  }

  function badgeList() {
    if (sb) return [];
    if (over && view === game.ply) {
      const k = game.pos.k;
      return over.winner === null
        ? [
            { sq: k[0], grade: "draw" },
            { sq: k[1], grade: "draw" },
          ]
        : [
            { sq: k[over.winner], grade: "win" },
            { sq: k[over.winner ^ 1], grade: "lose" },
          ];
    }
    if (!cfg().live || view < 1) return [];
    const w = view % 2 ? view : view - 1;
    const out = [];
    for (const k of [w, w + 1])
      if (k <= view && game.grades[k - 1])
        out.push({
          sq: (game.moves[k - 1] >> 7) & 127,
          grade: game.grades[k - 1].grade,
        });
    return out;
  }

  function render() {
    if (dead) return;
    const p = viewPosition();
    const lm = view > 0 ? game.moves[view - 1] : 0;
    const live = !sb && view === game.ply;
    const interactive = live || !!over;
    const tg =
      cfg().legal && interactive
        ? targets.map((m) => {
            const to = (m >> 7) & 127;
            return { to, cap: !!p.b[to] || m >> 14 === 2 };
          })
        : [];
    board.setOverlay({
      last: sb ? anaLast : lm ? [lm & 127, (lm >> 7) & 127] : null,
      sel: interactive ? sel : -1,
      check: p.inCheck() ? p.k[p.side] : -1,
      targets: tg,
      pre: premoves,
      hints: hintArrows(p),
    });
    board.setBadges(badgeList());
    const bottom = board.flip ? 1 : 0;
    q("#pt").innerHTML = rowHtml(bottom ^ 1, p);
    q("#pb").innerHTML = rowHtml(bottom, p);
    const hd = cfg().hints && hintDepth ? ` · hint depth ${hintDepth}` : "";
    let st;
    if (sb) {
      const so = sb.status();
      st = so.over
        ? so.text + " · analysis"
        : `${p.side ? "Black" : "White"} to move${p.inCheck() ? " — check" : ""} · analysis, not recorded${hd}`;
    } else if (!live)
      st = `Move ${view} of ${game.ply}${over ? " · move a piece to analyse" + hd : ""}`;
    else if (over) st = over.text + hd;
    else if (mode === "friend")
      st = `${p.side ? "Black" : "White"} to move${p.inCheck() ? " — check" : ""}`;
    else if (p.side === human)
      st = "Your move" + (p.inCheck() ? " — check" : "") + hd;
    else st = `${bot.name} is thinking…`;
    q("#st").textContent = st;
    renderMoves();
    updateEval();
  }

  q(".play").addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]"),
      m = e.target.closest("[data-p]");
    if (m) return navigate(+m.dataset.p);
    if (!a) return;
    const act = a.dataset.a;
    if (act === "new") askNew();
    else if (act === "undo") undo();
    else if (act === "resign") askResign();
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
    hintTok++;
    evalTok++;
    clearInterval(clockTimer);
    hintEngine.dispose();
    evalEngine.dispose();
    engine.dispose();
    analyzer.dispose();
    unsub();
    board.destroy();
    window.removeEventListener("keydown", key);
  };
}
