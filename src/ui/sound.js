import { store } from "../store/store.js";

const NAMES = [
  "move",
  "capture",
  "check",
  "castle",
  "promote",
  "end",
  "illegal",
  "notify",
];
const base = new URL("../../assets/sfx/", import.meta.url);
const pool = {};

for (const n of NAMES) {
  const a = new Audio(new URL(n + ".mp3", base));
  a.preload = "auto";
  pool[n] = a;
}

export function play(name) {
  if (!store.settings().sound) return;
  const a = pool[name];
  if (!a) return;
  const c = a.cloneNode();
  c.volume = 0.85;
  c.play().catch(() => {});
}
