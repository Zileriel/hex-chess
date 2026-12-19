import { svgEl } from "./dom.js";
import { PIECES } from "../core/pieces.js";

const SCALE = 0.55;

export const spriteUrl = (type, color) =>
  `assets/pieces/${color ? "black" : "white"}/${PIECES[type].Name.toLowerCase()}.svg`;

export function createSprite(type, color) {
  const g = svgEl("g", {
    class: "pc " + (color ? "bk" : "wh"),
    "data-t": type,
  });

  const w = PIECES[type].size[0] * SCALE;
  const h = PIECES[type].size[1] * SCALE;

  svgEl(
    "image",
    {
      href: spriteUrl(type, color),
      x: -w / 2,
      y: -h / 2 - 1,
      width: w,
      height: h,
    },
    g,
  );

  return g;
}
