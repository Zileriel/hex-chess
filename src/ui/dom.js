export const NS = "http://www.w3.org/2000/svg";
export const $ = (s, r = document) => r.querySelector(s);

export function html(tag, attrs = {}, parent) {
  const e = document.createElement(tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

export function svgEl(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

export function clear(e) {
  while (e.firstChild) e.removeChild(e.firstChild);
}
