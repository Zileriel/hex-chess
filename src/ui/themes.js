export const THEMES = {
  Slate: ["#d6dde6", "#a9b6c6", "#7d8da3"],
  Wood: ["#f0d9b5", "#d9b27c", "#b58863"],
  Forest: ["#e3ecd0", "#a9c48a", "#6f9a5b"],
  Ocean: ["#d3e7f3", "#8fbbd9", "#5b8db3"],
  Rose: ["#f5e1e4", "#dba9b4", "#b87686"],
  Mono: ["#e6e6e6", "#a8a8a8", "#6e6e6e"],
};

export function applyTheme(name) {
  const t = THEMES[name] || THEMES.Slate;
  t.forEach((c, i) => document.documentElement.style.setProperty("--c" + i, c));
}
