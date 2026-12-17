// Avatars: 0-15 are presets, 16 and up encode a custom Big Smile character (8*13*8*8*8*9*8 combinations).
const AV_MAX = 16 + 8 * 13 * 8 * 8 * 8 * 9 * 8 - 1;
/* One live game room. The server holds the answers and the clock, so clients cannot cheat. */
const DEF = { max: 20, timer: 20, pts: 1, speed: true, shuf: true, lb: true, auto: false, hostPlay: true, big: false, img: true, clip: 3 };
const TIMERS = [0, 10, 20, 30, 60]; // 0 = no timer: the question stays until everyone answers or the host moves on
const ROOM_TTL = 6 * 3600e3;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clean = (s, n) => String(s ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, n);

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.cfg = null;
    this.players = new Map(); // pid -> player
    this.socks = new Map();   // ws -> pid
    this.set = { ...DEF };
    this.ph = "lobby";
    this.qi = -1;
    this.order = [];
    this.aOrd = [0, 1, 2, 3];
    this.endsAt = 0;
    this.shownAt = 0;
    this.timer = null;
    this.d = {};
    this.dist = [0, 0, 0, 0];
    this.banned = new Set();
    this.ready = state.blockConcurrencyWhile(async () => { this.cfg = (await state.storage.get("cfg")) || null; });
  }

  async fetch(req) {
    await this.ready;
    const url = new URL(req.url);
    if (url.pathname === "/init") {
      if (this.cfg && Date.now() - this.cfg.created < ROOM_TTL && this.players.size) return new Response("taken", { status: 409 });
      const b = await req.json();
      this.cfg = { code: b.code, quiz: b.quiz, host: b.host, created: Date.now() };
      this.resetGame(true);
      await this.state.storage.put("cfg", this.cfg);
      return new Response("ok");
    }
    if (url.pathname === "/ws") {
      if (!this.cfg || Date.now() - this.cfg.created > ROOM_TTL) return new Response("no room", { status: 404 });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.accept();
      const user = req.headers.get("x-user-id") ? { id: req.headers.get("x-user-id"), name: req.headers.get("x-user-name") } : null;
      server.addEventListener("message", (e) => this.onMsg(server, user, e.data));
      server.addEventListener("close", () => this.onClose(server));
      server.addEventListener("error", () => this.onClose(server));
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response("not found", { status: 404 });
  }

  resetGame(full) {
    clearTimeout(this.timer);
    this.ph = "lobby"; this.qi = -1; this.d = {}; this.dist = [0, 0, 0, 0];
    if (full) { this.players.clear(); this.banned.clear(); this.set = { ...DEF }; }
    for (const p of this.players.values()) { p.score = 0; p.ans = {}; p.correct = 0; p.answered = 0; }
  }

  send(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch {} }

  onMsg(ws, user, raw) {
    if (typeof raw !== "string" || raw.length > 4000) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    const pid = this.socks.get(ws);
    const me = pid ? this.players.get(pid) : null;

    if (m.t === "hello" && !me) return this.hello(ws, user, m);
    if (!me) return;
    if (m.t === "answer") return this.answer(me, m);
    if (!me.isHost) return;
    // host-only commands
    if (m.t === "settings" && this.ph === "lobby") {
      const s = m.set || {};
      this.set = {
        max: Math.max(2, Math.min(50, s.max | 0 || this.set.max)),
        timer: TIMERS.includes(s.timer) ? s.timer : this.set.timer,
        pts: [0, 1, 2].includes(s.pts) ? s.pts : this.set.pts,
        // big = questions only on the host screen; phones get just the four shapes, and the host presents rather than plays
        speed: !!s.speed, shuf: !!s.shuf, lb: !!s.lb, auto: !!s.auto, big: !!s.big, img: s.img !== false, hostPlay: !s.big && !!s.hostPlay,
        clip: [1, 3, 5].includes(s.clip) ? s.clip : this.set.clip,
      };
      return this.broadcast();
    }
    if (m.t === "kick" && typeof m.pid === "string") {
      const p = this.players.get(m.pid);
      if (!p || p.isHost) return;
      this.banned.add(p.userId || p.tok);
      for (const s of p.conns) { this.send(s, { t: "kicked" }); try { s.close(4001, "kicked"); } catch {} this.socks.delete(s); }
      this.players.delete(p.pid);
      return this.broadcast();
    }
    if (m.t === "start" && this.ph === "lobby") {
      const idx = this.cfg.quiz.qs.map((_, i) => i);
      this.order = this.set.shuf ? shuffle(idx) : idx;
      for (const p of this.players.values()) { p.score = 0; p.ans = {}; p.correct = 0; p.answered = 0; }
      return this.nextQ();
    }
    if (m.t === "next" && (this.ph === "rev" || this.ph === "lb")) return this.advance();
    if (m.t === "skip" && this.ph === "q") return this.reveal();
    if (m.t === "again" && this.ph === "end") { this.resetGame(false); return this.broadcast(); }
  }

  hello(ws, user, m) {
    const tok = typeof m.tok === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(m.tok) ? m.tok : null;
    // Reconnect to an existing seat
    for (const p of this.players.values()) {
      if ((tok && p.tok === tok) || (user && p.userId === user.id)) {
        p.conns.add(ws); this.socks.set(ws, p.pid);
        this.send(ws, { t: "welcome", pid: p.pid, tok: p.tok });
        return this.broadcast();
      }
    }
    const isHost = !!user && user.id === this.cfg.host.id;
    if (!isHost) {
      if (this.banned.has(user?.id) || (tok && this.banned.has(tok))) { this.send(ws, { t: "error", e: "kicked" }); return ws.close(4001, "kicked"); }
      if (this.ph !== "lobby") { this.send(ws, { t: "error", e: "started" }); return ws.close(4002, "started"); }
      const count = [...this.players.values()].filter((p) => !p.isHost).length;
      if (count >= this.set.max) { this.send(ws, { t: "error", e: "full" }); return ws.close(4003, "full"); }
    }
    const name = user ? clean(user.name, 20) : clean(m.name, 16);
    if (!name) { this.send(ws, { t: "error", e: "name" }); return ws.close(4004, "name"); }
    const p = {
      pid: crypto.randomUUID().slice(0, 12), tok: crypto.randomUUID().replace(/-/g, ""),
      userId: user?.id || null, name, av: Math.max(0, Math.min(AV_MAX, m.av | 0)), isHost,
      score: 0, ans: {}, correct: 0, answered: 0, conns: new Set([ws]), joined: Date.now(),
    };
    this.players.set(p.pid, p); this.socks.set(ws, p.pid);
    this.send(ws, { t: "welcome", pid: p.pid, tok: p.tok });
    this.broadcast();
  }

  onClose(ws) {
    const pid = this.socks.get(ws);
    this.socks.delete(ws);
    const p = pid && this.players.get(pid);
    if (!p) return;
    p.conns.delete(ws);
    // In the lobby a player who leaves frees the seat; during a game the seat is kept for reconnects.
    if (!p.conns.size && this.ph === "lobby" && !p.isHost) this.players.delete(pid);
    this.broadcast();
  }

  playing() { return [...this.players.values()].filter((p) => !p.isHost || this.set.hostPlay); }
  q() { return this.cfg.quiz.qs[this.order[this.qi]]; }

  answer(p, m) {
    if (this.ph !== "q" || m.qi !== this.qi || !(m.c >= 0 && m.c <= 3) || (p.isHost && !this.set.hostPlay)) return;
    if (p.ans[this.qi]) return;
    p.ans[this.qi] = { c: m.c | 0, ms: Math.max(0, Date.now() - this.shownAt) };
    const pl = this.playing();
    if (pl.every((x) => x.ans[this.qi] || !x.conns.size)) return this.reveal();
    this.broadcast();
  }

  nextQ() {
    clearTimeout(this.timer);
    this.qi++;
    if (this.qi >= this.order.length) return this.finish();
    this.ph = "q"; this.d = {}; this.dist = [0, 0, 0, 0];
    this.aOrd = this.set.shuf ? shuffle([0, 1, 2, 3]) : [0, 1, 2, 3];
    this.shownAt = Date.now();
    this.endsAt = this.set.timer ? this.shownAt + this.set.timer * 1000 : 0;
    if (this.set.timer) this.timer = setTimeout(() => this.reveal(), this.set.timer * 1000 + 300);
    this.broadcast();
  }

  points(ms) {
    if (!this.set.pts) return 0;
    const f = Math.min(1, ms / ((this.set.timer || 60) * 1000));
    return Math.round((this.set.speed ? 500 + 500 * (1 - f) : 1000) * this.set.pts);
  }

  reveal() {
    if (this.ph !== "q") return;
    clearTimeout(this.timer);
    this.ph = "rev";
    const correct = this.aOrd.indexOf(this.q().c);
    for (const p of this.playing()) {
      const a = p.ans[this.qi];
      if (!a) continue;
      p.answered++;
      this.dist[a.c]++;
      const pts = a.c === correct ? this.points(a.ms) : 0;
      if (a.c === correct) p.correct++;
      p.score += pts; this.d[p.pid] = pts;
    }
    if (this.set.auto) this.timer = setTimeout(() => this.advance(), 5000);
    this.broadcast();
  }

  advance() {
    clearTimeout(this.timer);
    if (this.ph === "rev" && this.set.lb && this.qi < this.order.length - 1) {
      this.ph = "lb";
      if (this.set.auto) this.timer = setTimeout(() => this.advance(), 4000);
      return this.broadcast();
    }
    this.nextQ();
  }

  async finish() {
    this.ph = "end";
    this.broadcast();
    const ranked = this.playing().sort((a, b) => b.score - a.score);
    const stmts = [];
    ranked.forEach((p, i) => {
      if (!p.userId) return;
      const win = i === 0 && p.score > 0 ? 1 : 0;
      stmts.push(this.env.DB.prepare(
        "UPDATE stats SET games = games + 1, wins = wins + ?, answered = answered + ?, correct = correct + ?, points = points + ?, best = MAX(best, ?) WHERE user_id = ?"
      ).bind(win, p.answered, p.correct, p.score, p.score, p.userId));
    });
    if (stmts.length) { try { await this.env.DB.batch(stmts); } catch (e) { console.error("stats", e?.message); } }
  }

  view() {
    const qz = this.cfg.quiz;
    const v = {
      t: "state", code: this.cfg.code, ph: this.ph, qi: this.qi, n: qz.qs.length,
      title: qz.title, cat: qz.cat, kind: qz.kind || null, diff: qz.diff | 0, set: this.set,
      players: [...this.players.values()].sort((a, b) => a.joined - b.joined).map((p) => ({ pid: p.pid, name: p.name, av: p.av, score: p.score, host: p.isHost, on: p.conns.size > 0, plays: !p.isHost || this.set.hostPlay })),
    };
    if (this.ph === "q" || this.ph === "rev" || this.ph === "lb") {
      const q = this.q();
      v.q = { t: q.q, a: this.aOrd.map((i) => q.a[i]), img: (this.set.img !== false && q.img) || null };
      // Music: everyone hears the clip; the album cover (which would give it away) only after the answer.
      if (q.mu?.pv) v.q.mu = { pv: q.mu.pv, clip: this.set.clip, cover: this.ph === "q" ? null : q.mu.cover || null };
      v.left = this.endsAt ? Math.max(0, this.endsAt - Date.now()) : null;
      if (this.ph === "q") v.wait = this.playing().filter((p) => !p.ans[this.qi]).map((p) => p.pid);
      v.na = this.playing().filter((p) => p.ans[this.qi]).length;
      v.np = this.playing().length;
      if (this.ph !== "q") { v.c = this.aOrd.indexOf(q.c); v.f = q.f; v.d = this.d; v.dist = this.dist; }
    }
    return v;
  }

  broadcast() {
    const v = this.view();
    // In host-screen mode players' phones never receive the question or answer texts.
    const pad = this.set.big && v.q ? { ...v, q: { t: null, a: [null, null, null, null], img: null, mu: null }, f: null } : v;
    for (const [ws, pid] of this.socks) {
      const p = this.players.get(pid);
      const mine = p && this.qi >= 0 ? p.ans[this.qi] : null;
      this.send(ws, { ...(p?.isHost ? v : pad), you: pid, host: !!p?.isHost, my: mine ? mine.c : null });
    }
  }
}
