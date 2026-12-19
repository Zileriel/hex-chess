import { Position } from "./position.js";
import { Searcher } from "./search.js";

const searcher = new Searcher();

self.onmessage = (e) => {
  const { id, position, opts } = e.data;
  const pos = Position.from(position);
  const sign = pos.side ? -1 : 1;
  const conv = (ls) =>
    ls
      .slice(0, opts.multi > 1 ? opts.multi : 1)
      .map((l) => ({ move: l.m, score: l.s * sign }));
  const r = searcher.search(
    pos,
    opts,
    opts.stream
      ? (ls, d) =>
          self.postMessage({ id, partial: true, lines: conv(ls), depth: d })
      : null,
  );
  const chosen = r.lines.length
    ? searcher.pick(r.lines, opts.noise || 0).m
    : null;
  self.postMessage({
    id,
    move: chosen,
    lines: conv(r.lines),
    depth: r.depth,
    nodes: r.nodes,
    mate: !r.lines.length && pos.inCheck(),
  });
};
