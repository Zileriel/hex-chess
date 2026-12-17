export class EngineClient {
  constructor() {
    this.id = 0;
    this.pending = null;
    this.spawn();
  }

  spawn() {
    if (this.worker) this.worker.terminate();
    this.worker = new Worker(new URL("./worker.js", import.meta.url), {
      type: "module",
    });
    this.worker.onmessage = (e) => {
      const p = this.pending;
      if (p && p.id === e.data.id) {
        this.pending = null;
        p.resolve(e.data);
      }
    };
  }

  cancel() {
    if (!this.pending) return;
    this.pending.resolve(null);
    this.pending = null;
    this.spawn();
  }

  run(position, opts) {
    this.cancel();
    return new Promise((resolve) => {
      const id = ++this.id;
      this.pending = { id, resolve };
      this.worker.postMessage({ id, position: position.toJSON(), opts });
    });
  }

  bot(position, bot) {
    return this.run(position, {
      depth: bot.depth,
      time: bot.time,
      noise: bot.noise,
    });
  }

  analyze(position, { depth = 8, time = 1500, multi = 3 } = {}) {
    return this.run(position, { depth, time, multi });
  }

  dispose() {
    this.worker.terminate();
  }
}
