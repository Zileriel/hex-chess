import { PIECES } from "../core/pieces.js";
import { cells } from "../core/board.js";
import { positionFrom } from "../engine/setup.js";
import { createSprite, spriteUrl } from "./sprites.js";
import { openDialog, closeDialog } from "./dialog.js";

const SQ = Math.sqrt(3) / 2;
const pts = (x, y, r) =>
  [0, 1, 2, 3, 4, 5]
    .map(
      (k) =>
        (x + r * Math.cos((k * Math.PI) / 3)).toFixed(1) +
        "," +
        (y + r * Math.sin((k * Math.PI) / 3)).toFixed(1),
    )
    .join(" ");

const SPECIAL =
  "En passant: if an enemy pawn double-steps past your pawn, capture it on the next move by moving to the hex it skipped. Castling: with king and rook unmoved, the path clear and the crossed hexes safe, the king slides 2 hexes toward the rook and the rook lands on the hex the king crossed.";

function mini(t) {
  const s = 13,
    mg = 14,
    w = 14 * s + 2 * mg,
    h = 20 * SQ * s + 2 * mg;
  const xy = (c, y) => [mg + s + c * 1.5 * s, mg + (10 - y) * SQ * s];
  const pos = positionFrom({
    w: `${t}e6`,
    b: t === "P" ? "Pd6 Pf6" : "",
    side: 0,
  });
  let out = "";
  cells.forEach((q) => {
    const [x, y] = xy(q.c, q.y);
    out += `<polygon points="${pts(x, y, s - 1.2)}" class="h c${((q.y % 3) + 3) % 3}" style="stroke-width:1.4"/>`;
  });
  pos.gen(false).forEach((m) => {
    const to = (m >> 7) & 127,
      [x, y] = xy(cells[to].c, cells[to].y);
    out += pos.b[to]
      ? `<circle cx="${x}" cy="${y}" r="${s - 3}" class="rg" style="stroke-width:2"/>`
      : `<circle cx="${x}" cy="${y}" r="3.3" class="hd"/>`;
  });
  for (let i = 0; i < cells.length; i++) {
    const p = pos.b[i];
    if (!p) continue;
    const [x, y] = xy(cells[i].c, cells[i].y);
    const node = createSprite(Object.keys(PIECES)[(p - 1) >> 1], (p - 1) & 1);
    out += `<g transform="translate(${x} ${y}) scale(${s / 40})">${node.outerHTML}</g>`;
  }
  return `<svg class="mini" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${out}</svg>`;
}

export function openHelp(k = "K") {
  const tabs = [...Object.keys(PIECES), "X"]
    .map(
      (x) =>
        `<button class="tab ${x === k ? "on" : ""}" data-a="tab:${x}">${
          x === "X"
            ? '<i class="bi bi-stars"></i> Special'
            : `<img class="ti" src="${spriteUrl(x, 0)}" alt="">${PIECES[x].name}`
        }</button>`,
    )
    .join("");
  const desc = k === "X" ? SPECIAL : PIECES[k].desc;
  openDialog(
    `<h2>How pieces move</h2><div class="tabs">${tabs}</div><p class="desc">${desc}</p>${k === "X" ? "" : mini(k)}<div class="actions"><button class="btn primary" data-a="close">Got it</button></div>`,
    (a) => {
      if (a === "close") closeDialog();
      else if (a.startsWith("tab:")) openHelp(a.slice(4));
    },
  );
}
