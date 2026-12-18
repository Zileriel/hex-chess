import { store } from "../store/store.js";

const FILES = {
  move: ["move-self", "move-opponent"],
  capture: ["capture"],
  check: ["check"],
  castle: ["castle"],
  promote: ["promote"],
  end: ["game-end"],
  start: ["game-start"],
  win: ["game-win"],
  lose: ["game-lose"],
  premove: ["premove"],
  correct: ["puzzle-correct"],
  wrong: ["puzzle-wrong"],
  illegal: ["illegal"],
  notify: ["notification"],
};
const EXTS = ["mp3", "ogg", "wav", "m4a"];
const base = new URL("../../assets/sfx/", import.meta.url);
const buffers = {};
const loading = {};
let ctx = null;

function context() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (C) ctx = new C();
  }
  return ctx;
}

async function fetchBuffer(name) {
  const c = context();
  if (!c) return null;
  for (const f of FILES[name])
    for (const e of EXTS) {
      try {
        const res = await fetch(new URL(`${f}.${e}`, base));
        if (!res.ok) continue;
        return await c.decodeAudioData(await res.arrayBuffer());
      } catch (err) {}
    }
  console.warn(
    `Sound "${name}" not found in assets/sfx. Tried: ${FILES[name].join(", ")}`,
  );
  return null;
}

function load(name) {
  if (!loading[name])
    loading[name] = fetchBuffer(name).then((b) => {
      buffers[name] = b;
      return b;
    });
  return loading[name];
}

Object.keys(FILES).forEach(load);

const unlock = () => {
  const c = context();
  if (c && c.state === "suspended") c.resume();
};
window.addEventListener("pointerdown", unlock);
window.addEventListener("keydown", unlock);

export function play(name) {
  if (!store.settings().sound || !FILES[name]) return;
  const c = context();
  if (!c) return;
  if (c.state === "suspended") c.resume();
  const buf = buffers[name];
  if (!buf) return;
  const src = c.createBufferSource(),
    gain = c.createGain();
  src.buffer = buf;
  gain.gain.value = 0.85;
  src.connect(gain).connect(c.destination);
  src.start();
}
