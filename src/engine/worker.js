import { Position } from "./position.js";
import { Searcher } from "./search.js";

const searcher = new Searcher();

self.onmessage = (e) => {
  const { id, position, opts } = e.data;
  const pos = Position.from(position);
  const sign = pos.side ? -1 : 1;
  const r = searcher.search(pos, opts);
  const top =
    opts.multi > 1 ? r.lines.slice(0, opts.multi) : r.lines.slice(0, 1);
  const lines = top.map((l) => ({ move: l.m, score: l.s * sign }));
  const chosen = r.lines.length
    ? searcher.pick(r.lines, opts.noise || 0).m
    : null;
  self.postMessage({
    id,
    move: chosen,
    lines,
    depth: r.depth,
    nodes: r.nodes,
    mate: !r.lines.length && pos.inCheck(),
  });
};
