import { store } from "./store/store.js";
import { applyTheme } from "./ui/themes.js";
import { openSettings } from "./ui/settings.js";
import { openHelp } from "./ui/help.js";
import { mountHome } from "./ui/home.js";
import { mountBots } from "./ui/bots.js";
import { mountPlay } from "./ui/play.js";
import { mountPuzzleList, mountPuzzle } from "./ui/puzzles.js";
import { verifyPuzzles } from "./puzzles/verify.js";

window.verifyPuzzles = verifyPuzzles;

const view = document.getElementById("view");
let unmount = null;

function parse() {
  const [a, b, c, d] = location.hash
    .replace(/^#\/?/, "")
    .split("/")
    .filter(Boolean);
  if (a === "bots") return [mountBots, {}];
  if (a === "play" && b === "friend") return [mountPlay, { mode: "friend" }];
  if (a === "play" && b === "bot")
    return [mountPlay, { mode: "bot", bot: c, side: d || "w" }];
  if (a === "puzzles") return [mountPuzzleList, {}];
  if (a === "puzzle") return [mountPuzzle, { id: b }];
  return [mountHome, {}];
}

function render() {
  if (unmount) unmount();
  view.innerHTML = "";
  const [mount, params] = parse();
  unmount = mount(view, params) || null;
}

store.subscribe((d) => applyTheme(d.settings.theme));
window.addEventListener("hashchange", render);
document.getElementById("btn-help").onclick = () => openHelp();
document.getElementById("btn-set").onclick = openSettings;
document.getElementById("brand").onclick = () => (location.hash = "#/");
applyTheme(store.settings().theme);
render();
