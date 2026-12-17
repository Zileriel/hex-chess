const KEY = "hexchess.v3";

const defaults = {
  rating: 0,
  games: 0,
  solved: [],
  settings: {
    theme: "Slate",
    sound: true,
    premoves: true,
    legal: true,
    coords: true,
    live: true,
    hints: false,
  },
};

const clone = (o) => JSON.parse(JSON.stringify(o));

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || "{}");
    return {
      ...clone(defaults),
      ...d,
      settings: { ...defaults.settings, ...(d.settings || {}) },
    };
  } catch (e) {
    return clone(defaults);
  }
}

const data = load();
const subs = new Set();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) {}
  subs.forEach((f) => f(data));
}

export const store = {
  get: () => data,
  settings: () => data.settings,
  setSetting(k, v) {
    data.settings[k] = v;
    persist();
  },
  addRating(d) {
    data.rating = Math.max(0, Math.round(data.rating + d));
    persist();
    return data.rating;
  },
  addGame() {
    data.games++;
    persist();
  },
  markSolved(id) {
    if (!data.solved.includes(id)) data.solved.push(id);
    persist();
  },
  subscribe(f) {
    subs.add(f);
    return () => subs.delete(f);
  },
};
