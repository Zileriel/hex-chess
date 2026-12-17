import { EngineClient } from "../engine/client.js";
import { Position } from "../engine/position.js";
import { MATE } from "../engine/search.js";

function summarize(pos, r) {
  const lines = r.lines;
  const score = lines.length
    ? lines[0].score
    : r.mate
      ? pos.side
        ? MATE
        : -MATE
      : 0;
  return { score, lines, depth: r.depth, over: !lines.length };
}

export class Analyzer {
  constructor(onInfo) {
    this.client = new EngineClient();
    this.onInfo = onInfo;
    this.token = 0;
    this.reset(null);
  }

  reset(game) {
    this.client.cancel();
    this.token++;
    this.game = game;
    this.infos = [];
    this.queue = [];
    this.running = false;
  }

  trim(n) {
    this.infos.length = Math.min(this.infos.length, n + 1);
    this.queue = this.queue.filter((x) => x <= n);
  }

  info(ply) {
    return this.infos[ply] || null;
  }

  request(ply) {
    if (!this.game || this.infos[ply] || this.queue.includes(ply)) return;
    this.queue.push(ply);
    this.pump();
  }

  async pump() {
    if (this.running) return;
    this.running = true;
    const tok = this.token;
    while (this.queue.length && tok === this.token) {
      const ply = this.queue.pop();
      if (this.infos[ply] || ply >= this.game.snaps.length) continue;
      const pos = Position.from(this.game.snaps[ply]);
      const r = await this.client.analyze(pos, {
        depth: 9,
        time: 800,
        multi: 3,
      });
      if (tok !== this.token || !r) break;
      this.infos[ply] = summarize(pos, r);
      this.onInfo(ply);
    }
    if (tok === this.token) this.running = false;
  }

  dispose() {
    this.token++;
    this.client.dispose();
  }
}
