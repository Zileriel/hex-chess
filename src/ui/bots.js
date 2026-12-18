import { BOTS } from "../engine/levels.js";

export function mountBots(root) {
  let sel = "biscuit",
    side = "w";
  const sides = [
    ["w", "White", "bi-circle"],
    ["b", "Black", "bi-circle-fill"],
    ["r", "Random", "bi-shuffle"],
  ];
  const draw = () => {
    root.innerHTML = `<section class="page">
      <a class="back" href="#/"><i class="bi bi-arrow-left"></i> Home</a>
      <h1>Choose your opponent</h1>
      <div class="botlist">${BOTS.map(
        (b) =>
          `<button class="bot ${b.id === sel ? "on" : ""}" data-b="${b.id}">
            <img class="bav" src="${b.avatar}" alt="${b.name}" />
            <b>${b.name}</b>
            <span class="belo">${b.elo}</span>
          </button>`,
      ).join("")}</div>
      <div class="startbar">
        <div class="seg">${sides
          .map(
            ([v, l, ic]) =>
              `<button class="${v === side ? "on" : ""}" data-s="${v}"><i class="bi ${ic}"></i> ${l}</button>`,
          )
          .join("")}</div>
        <a class="btn primary" href="#/play/bot/${sel}/${side}">Start game <i class="bi bi-arrow-right"></i></a>
      </div>
    </section>`;
  };
  root.onclick = (e) => {
    const b = e.target.closest("[data-b]"),
      s = e.target.closest("[data-s]");
    if (b) {
      sel = b.dataset.b;
      draw();
    } else if (s) {
      side = s.dataset.s;
      draw();
    }
  };
  draw();
  return () => {
    root.onclick = null;
  };
}
