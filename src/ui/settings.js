import { store } from "../store/store.js";
import { THEMES } from "./themes.js";
import { openDialog, closeDialog } from "./dialog.js";

const OPTS = [
  ["sound", "Sound effects", ""],
  ["live", "Live analysis", "Evaluation bar and move ratings"],
  ["hints", "Hints", "Show top engine moves. Bot games only"],
  ["premoves", "Premoves", ""],
  ["legal", "Show legal moves", ""],
  ["coords", "Board coordinates", ""],
];

export function openSettings() {
  const s = store.settings();
  const row = ([k, l, sub]) =>
    `<label class="opt"><span><b>${l}</b>${sub ? `<small>${sub}</small>` : ""}</span><input type="checkbox" data-k="${k}" ${s[k] ? "checked" : ""}><i></i></label>`;
  const sw = Object.keys(THEMES)
    .map(
      (k) =>
        `<button class="sw ${s.theme === k ? "on" : ""}" data-a="theme:${k}" title="${k}">${THEMES[k].map((c) => `<i style="background:${c}"></i>`).join("")}</button>`,
    )
    .join("");
  const dlg = openDialog(
    `<h2>Settings</h2><div class="lbl">Board theme</div><div class="swatches">${sw}</div>${OPTS.map(row).join("")}<div class="actions"><button class="btn primary" data-a="close">Done</button></div>`,
    (a, b) => {
      if (a === "close") closeDialog();
      else if (a.startsWith("theme:")) {
        store.setSetting("theme", a.slice(6));
        b.parentNode
          .querySelectorAll(".sw")
          .forEach((x) => x.classList.toggle("on", x === b));
      }
    },
  );
  dlg.onchange = (e) => {
    const k = e.target.dataset.k;
    if (k) store.setSetting(k, e.target.checked);
  };
}
