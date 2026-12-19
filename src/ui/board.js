import { BOARD_SIZE, FILES, MAX_RANK, heightOf, cells } from "../core/board.js";
import { TYPES, typeOf, colorOf, decode } from "../engine/position.js";
import { GRADES } from "../analysis/review.js";
import { html, svgEl, clear } from "./dom.js";
import { createSprite } from "./sprites.js";

const S = 40;
const SQ = Math.sqrt(3) / 2;
const VB = [-2.4 * S, -1.6 * S, 15.3 * S, 20.7 * S];
const MAX_Y = MAX_RANK - 1;
const colH = (c) => 11 - Math.abs(c - 5);
const hexPts = (x, y, r) =>
  [0, 1, 2, 3, 4, 5]
    .map(
      (k) =>
        (x + r * Math.cos((k * Math.PI) / 3)).toFixed(1) +
        "," +
        (y + r * Math.sin((k * Math.PI) / 3)).toFixed(1),
    )
    .join(" ");

export class BoardView {
  constructor(root, handlers) {
    this.h = handlers;
    this.flip = false;
    this.coords = true;
    this.ov = {};
    this.user = { marks: new Set(), arrows: [] };
    this.tmp = null;
    this.drag = null;
    this.rs = -1;
    this.bs = "";
    this.badgeList = [];
    this.els = new Array(BOARD_SIZE).fill(null);
    this.codes = new Array(BOARD_SIZE).fill(0);
    this.timers = new Set();
    this.wrap = html("div", { class: "board" }, root);
    this.svg = svgEl("svg", { viewBox: VB.join(" "), class: "bd" }, this.wrap);
    this.L = {};
    for (const n of [
      "cells",
      "hov",
      "coords",
      "hl",
      "marks",
      "dots",
      "pieces",
      "arrows",
      "fx",
    ])
      this.L[n] = svgEl("g", {}, this.svg);
    this.badges = [0, 1].map(() => {
      const b = html("div", { class: "badge" }, this.wrap);
      b.hidden = true;
      return b;
    });
    this.layout();
    this.drawCells();
    this.bind();
  }

  later(fn, ms) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);
    this.timers.add(id);
  }

  layout() {
    this.P = cells.map((q) => {
      const y = this.flip ? -q.y : q.y;

      return {
        x: q.c * 1.5 * S,
        y: (MAX_Y - y) * SQ * S,
      };
    });
  }

  drawCells() {
    clear(this.L.hov);
    clear(this.L.cells);
    clear(this.L.coords);

    cells.forEach((q, i) => {
      const y = this.flip ? -q.y : q.y;

      svgEl(
        "polygon",
        {
          points: hexPts(this.P[i].x, this.P[i].y, S - 4.5),
          class: "h c" + (((y % 3) + 3) % 3),
        },
        this.L.cells,
      );
    });

    if (!this.coords) return;

    const lab = (c, y, t, k, v) => {
      const x = c * 1.5 * S,
        yy = (MAX_Y - y) * SQ * S;
      svgEl(
        "circle",
        { cx: x, cy: yy, r: 15, class: "cohit", "data-k": k, "data-v": v },
        this.L.coords,
      );
      const e = svgEl("text", { x, y: yy, class: "co" }, this.L.coords);
      e.textContent = t;
    };

    // File labels.
    for (let c = 0; c < FILES.length; c++)
      lab(c, -(heightOf(c) - 1) - 2, FILES[c], "f", c);

    // Rank labels.
    for (let r = 1; r <= MAX_RANK; r++) {
      let best = null;

      cells.forEach((q) => {
        const rank = this.flip ? heightOf(q.c) + 1 - q.r : q.r;

        if (rank !== r) return;

        const y = this.flip ? -q.y : q.y;

        if (!best || q.c < best[0]) {
          best = [q.c, y];
        }
      });

      if (best) lab(best[0] - 1, best[1] + (r >= 7 ? 0.35 : 0), r, "r", r);
    }
  }

  hover(k, v) {
    clear(this.L.hov);
    if (!k) return;
    cells.forEach((q, i) => {
      const hit =
        k === "f"
          ? q.c === v
          : (this.flip ? heightOf(q.c) + 1 - q.r : q.r) === v;
      if (hit)
        svgEl(
          "polygon",
          { points: hexPts(this.P[i].x, this.P[i].y, S - 4.5), class: "hv" },
          this.L.hov,
        );
    });
  }

  setCoords(v) {
    this.coords = v;
    this.drawCells();
  }

  setFlip(f) {
    this.flip = f;
    this.layout();
    this.drawCells();
    this.els.forEach((el, i) => el && this.place(el, i));
    this.bs = "";
    this.setBadges(this.badgeList);
    this.draw();
  }

  place(el, i) {
    el.style.transform = `translate(${this.P[i].x}px,${this.P[i].y}px)`;
  }

  kill(el) {
    el.classList.add("dead");
    setTimeout(() => el.remove(), 260);
  }

  spawn(i, code) {
    const g = createSprite(TYPES[typeOf(code)], colorOf(code));
    this.place(g, i);
    this.L.pieces.appendChild(g);
    this.els[i] = g;
    this.codes[i] = code;
  }

  setPieces(b, move) {
    let promo = -1;
    if (move) {
      const { from, to, flag } = decode(move),
        el = this.els[from];
      if (el) {
        if (this.els[to]) this.kill(this.els[to]);
        this.els[to] = el;
        this.codes[to] = this.codes[from];
        this.els[from] = null;
        this.codes[from] = 0;
        el.classList.remove("dragging");
        this.place(el, to);
        if (flag === 4) promo = to;
      }
    }
    for (let i = 0; i < BOARD_SIZE; i++) {
      const want = b[i];
      if (this.codes[i] === want) continue;
      if (promo === i) {
        const old = this.els[i];
        this.codes[i] = want;
        this.later(() => {
          if (this.els[i] === old) {
            this.kill(old);
            this.spawn(i, want);
          }
        }, 230);
        continue;
      }
      if (this.els[i]) {
        this.kill(this.els[i]);
        this.els[i] = null;
      }
      this.codes[i] = 0;
      if (want) this.spawn(i, want);
    }
  }

  setOverlay(o) {
    this.ov = o;
    this.draw();
  }

  setBadges(list) {
    this.badgeList = list;
    const key = list.map((x) => x.sq + ":" + x.grade).join("|");
    if (key === this.bs) return;
    this.bs = key;
    this.badges.forEach((b, j) => {
      const it = list[j];
      if (!it || it.sq < 0 || !it.grade) {
        b.hidden = true;
        return;
      }
      const g = GRADES[it.grade],
        p = this.P[it.sq],
        dup = j > 0 && list[0].sq === it.sq;
      b.className = "badge";
      b.style.left =
        ((p.x - VB[0] + (dup ? -S * 0.6 : S * 0.6)) / VB[2]) * 100 + "%";
      b.style.top = ((p.y - VB[1] - S * 0.62) / VB[3]) * 100 + "%";
      b.style.background = g.color;
      b.title = g.label;
      b.innerHTML = g.html || `<i class="bi ${g.icon}"></i>`;
      b.hidden = false;
      void b.offsetWidth;
      b.classList.add("pop");
    });
  }

  shake(cls, ms) {
    const w = this.wrap;
    w.classList.remove(cls);
    void w.offsetWidth;
    w.classList.add(cls);
    this.later(() => w.classList.remove(cls), ms);
  }

  fxAdd(tag, attrs, ms) {
    const e = svgEl(tag, attrs, this.L.fx);
    this.later(() => e.remove(), ms);
    return e;
  }

  burst(p, n, ms, fill) {
    for (let k = 0; k < n; k++) {
      const ang = (k * Math.PI * 2) / n,
        dist = 18 + (k % 3) * 7 + (fill ? 20 : 0);
      const d = this.fxAdd(
        "circle",
        { cx: p.x, cy: p.y, r: 3 + (k % 3), class: "particle" },
        ms,
      );
      if (fill) d.style.fill = fill;
      d.style.setProperty("--dx", `${Math.cos(ang) * dist}px`);
      d.style.setProperty("--dy", `${Math.sin(ang) * dist}px`);
    }
  }

  moveFx(move, captured, kingSq) {
    const { from, to } = decode(move),
      a = this.P[from],
      b = this.P[to];
    this.fxAdd(
      "path",
      { d: `M${a.x},${a.y} L${b.x},${b.y}`, pathLength: 1, class: "trail" },
      460,
    );
    if (captured) {
      this.fxAdd(
        "circle",
        { cx: b.x, cy: b.y, r: S * 0.62, class: "rip" },
        540,
      );
      this.burst(b, 9, 520);
      this.shake("shake", 220);
    }
    if (kingSq >= 0) {
      const k = this.P[kingSq];
      this.fxAdd(
        "circle",
        { cx: k.x, cy: k.y, r: S * 0.72, class: "rip red" },
        540,
      );
    }
  }

  brilliant(move) {
    const w = this.wrap;
    const t = this.fxAdd(
      "text",
      { x: VB[0] + VB[2] / 2, y: VB[1] + VB[3] / 2, class: "bt" },
      1300,
    );
    t.textContent = "BRILLIANT";
    w.classList.add("glow");
    if (move) {
      const { from, to, flag } = decode(move),
        el = this.els[to];
      this.burst(this.P[to], 18, 700, "#f6d365");
      if (el && (flag === 0 || flag === 1) && !this.drag) {
        el.style.transition = "none";
        this.place(el, from);
        void el.getBoundingClientRect();
        el.style.transition = "";
        w.classList.add("slow");
        this.place(el, to);
        this.later(() => w.classList.remove("slow"), 1200);
      }
    }
    this.later(() => {
      w.classList.remove("glow");
      this.shake("bshake", 460);
    }, 1180);
  }

  blunder() {
    this.shake("blshake", 520);
    const b = document.body;
    b.classList.remove("blunder-flash");
    void b.offsetWidth;
    b.classList.add("blunder-flash");
    this.later(() => b.classList.remove("blunder-flash"), 1200);
  }

  clearFx() {
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    clear(this.L.fx);
    this.wrap.classList.remove("glow", "slow", "shake", "bshake", "blshake");
    document.body.classList.remove("blunder-flash");
  }

  arrow(a, b, cls) {
    if (a === b) return;
    const p = this.P[a],
      q = this.P[b];
    const dx = q.x - p.x,
      dy = q.y - p.y,
      L = Math.hypot(dx, dy),
      ux = dx / L,
      uy = dy / L;
    const head = Math.min(26, L * 0.45),
      hw = 12;
    const tip = { x: q.x - ux * 4, y: q.y - uy * 4 };
    const base = { x: tip.x - ux * head, y: tip.y - uy * head };
    const g = svgEl("g", { class: "arr " + cls }, this.L.arrows);
    const x2 = base.x + ux * 2,
      y2 = base.y + uy * 2;
    const pts = `${tip.x},${tip.y} ${base.x - uy * hw},${base.y + ux * hw} ${base.x + uy * hw},${base.y - ux * hw}`;
    svgEl("line", { x1: p.x, y1: p.y, x2, y2, class: "ol" }, g);
    svgEl("polygon", { points: pts, class: "ol" }, g);
    svgEl("line", { x1: p.x, y1: p.y, x2, y2 }, g);
    svgEl("polygon", { points: pts }, g);
  }

  draw() {
    const o = this.ov,
      P = this.P;
    ["hl", "marks", "dots", "arrows"].forEach((n) => clear(this.L[n]));
    const hl = (i, c) =>
      svgEl(
        "polygon",
        { points: hexPts(P[i].x, P[i].y, S - 4.5), class: "ov " + c },
        this.L.hl,
      );
    if (o.last) {
      hl(o.last[0], "lm");
      hl(o.last[1], "lm");
    }
    if (o.sel >= 0) hl(o.sel, "sel");
    if (o.check >= 0) hl(o.check, "chk");
    (o.pre || []).forEach((q) => {
      hl(q.f, "pre");
      hl(q.t, "pre");
    });
    this.user.marks.forEach((i) =>
      svgEl(
        "polygon",
        { points: hexPts(P[i].x, P[i].y, S - 7), class: "mk" },
        this.L.marks,
      ),
    );
    (o.targets || []).forEach((t) =>
      t.cap
        ? svgEl(
            "circle",
            { cx: P[t.to].x, cy: P[t.to].y, r: S - 10, class: "rg" },
            this.L.dots,
          )
        : svgEl(
            "circle",
            { cx: P[t.to].x, cy: P[t.to].y, r: 8, class: "dt" },
            this.L.dots,
          ),
    );
    (o.hints || []).forEach((h) => this.arrow(h.f, h.t, "hint r" + h.rank));
    (o.pre || []).forEach((q) => this.arrow(q.f, q.t, "pre"));
    this.user.arrows.forEach((k) => {
      const [a, b] = k.split(">");
      this.arrow(+a, +b, "user");
    });
    if (this.tmp) this.arrow(this.tmp[0], this.tmp[1], "user");
  }

  point(e) {
    const q = this.svg.createSVGPoint();
    q.x = e.clientX;
    q.y = e.clientY;
    return q.matrixTransform(this.svg.getScreenCTM().inverse());
  }

  cellAt(e) {
    const p = this.point(e);
    let best = -1,
      bd = S * 0.88;
    this.P.forEach((c, i) => {
      const d = Math.hypot(c.x - p.x, c.y - p.y);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  }

  bind() {
    const svg = this.svg;

    svg.addEventListener("contextmenu", (e) => e.preventDefault());

    svg.addEventListener("pointerdown", (e) => {
      if (e.button === 2) {
        this.rs = this.cellAt(e);
        return;
      }
      if (e.button !== 0) return;
      const i = this.cellAt(e);
      if (this.user.marks.size || this.user.arrows.length) {
        this.user.marks.clear();
        this.user.arrows = [];
        this.draw();
      }
      const grab = i >= 0 && !!this.els[i] && this.h.grab(i);
      this.drag = {
        from: grab ? i : -1,
        at: i,
        x: e.clientX,
        y: e.clientY,
        moved: false,
      };
      if (grab) {
        try {
          svg.setPointerCapture(e.pointerId);
        } catch (_) {}
      }
    });

    svg.addEventListener("pointermove", (e) => {
      if (this.rs >= 0) {
        const j = this.cellAt(e),
          t = j >= 0 && j !== this.rs ? [this.rs, j] : null;
        if (String(t) !== String(this.tmp)) {
          this.tmp = t;
          this.draw();
        }
        return;
      }
      const d = this.drag;
      if (!d || d.from < 0 || !this.els[d.from]) return;
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) {
        d.moved = true;
        this.els[d.from].classList.add("dragging");
      }
      if (d.moved) {
        const p = this.point(e);
        this.els[d.from].style.transform = `translate(${p.x}px,${p.y}px)`;
      }
    });

    this.L.coords.addEventListener("pointerover", (e) => {
      const d = e.target.dataset;
      if (d && d.k) this.hover(d.k, +d.v);
    });

    this.L.coords.addEventListener("pointerout", (e) => {
      if (e.target.dataset && e.target.dataset.k) this.hover(null);
    });

    this.onUp = (e) => this.up(e);
    this.onCancel = () => this.cancel();

    window.addEventListener("pointerup", this.onUp);
    window.addEventListener("pointercancel", this.onCancel);
  }

  up(e) {
    if (e.button === 2 && this.rs >= 0) {
      const j = this.cellAt(e);
      this.tmp = null;
      if (j === this.rs)
        this.user.marks.has(j)
          ? this.user.marks.delete(j)
          : this.user.marks.add(j);
      else if (j >= 0) {
        const k = this.rs + ">" + j,
          x = this.user.arrows.indexOf(k);
        x >= 0 ? this.user.arrows.splice(x, 1) : this.user.arrows.push(k);
      }
      this.rs = -1;
      this.draw();
      return;
    }
    const d = this.drag;
    if (!d || e.button !== 0) return;
    this.drag = null;
    if (d.moved) {
      const el = this.els[d.from];
      if (el) el.classList.remove("dragging");
      const t = this.cellAt(e);
      const ok = t >= 0 && t !== d.from && this.h.drop(d.from, t);
      if (!ok && el && this.els[d.from] === el) this.place(el, d.from);
    } else if (d.from < 0) this.h.click(d.at);
  }

  cancel() {
    const d = this.drag;
    this.drag = null;
    if (d && d.moved && this.els[d.from]) {
      this.els[d.from].classList.remove("dragging");
      this.place(this.els[d.from], d.from);
    }
    if (this.rs >= 0) {
      this.rs = -1;
      this.tmp = null;
      this.draw();
    }
  }

  destroy() {
    this.clearFx();
    window.removeEventListener("pointerup", this.onUp);
    window.removeEventListener("pointercancel", this.onCancel);
  }
}
