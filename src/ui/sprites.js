import { svgEl } from "./dom.js";
import { PIECES } from "../core/pieces.js";

export function createSprite(type, color) {
  const g = svgEl("g", {
    class: "pc " + (color ? "bk" : "wh"),
    "data-t": type,
  });
  const a = PIECES[type].art;
  svgEl("path", { d: a.body, class: "pb" }, g);
  (a.detail || []).forEach((d) => svgEl("path", { d, class: "pd" }, g));
  (a.dots || []).forEach(([cx, cy, r, k]) =>
    svgEl("circle", { cx, cy, r, class: k === "accent" ? "pa" : "pk" }, g),
  );
  return g;
}
