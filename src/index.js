import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
// Avatars: 0-15 are presets, 16 and up encode a custom Big Smile character (8*13*8*8*8*9*8 combinations).
const AV_MAX = 16 + 8 * 13 * 8 * 8 * 8 * 9 * 8 - 1;
export { Room } from "./room.js";

/* ---------------- helpers ---------------- */
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const rand = (n = 32) => b64u(crypto.getRandomValues(new Uint8Array(n)));
const sha256 = async (s) => b64u(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const now = () => Date.now();

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
const err = (status, code) => json({ error: code }, status);

const PBKDF2_ITERS = 100000; // Workers' maximum for PBKDF2
async function hashPassword(password, saltB64, iters = PBKDF2_ITERS) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const salt = Uint8Array.from(atob(saltB64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iters }, key, 256);
  return b64u(bits);
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Browsers cap cookie lifetime at about 400 days, so sessions are renewed while in use:
// a person stays signed in until they log out.
const SESSION_DAYS = 400;
const RENEW_BELOW_DAYS = 370;
const cookieOf = (req, name) => {
  const c = req.headers.get("cookie") || "";
  for (const part of c.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1);
  }
  return null;
};
const sessionCookie = (token, maxAge) =>
  `sid=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

async function currentUser(req, env) {
  const tok = cookieOf(req, "sid");
  if (!tok || tok.length > 100) return null;
  const th = await sha256(tok);
  const row = await env.DB.prepare(
    "SELECT u.id, u.username, u.avatar, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?"
  ).bind(th).first();
  if (!row || row.expires_at < now()) return null;
  const user = { id: row.id, username: row.username, avatar: row.avatar };
  if (row.expires_at - now() < RENEW_BELOW_DAYS * 864e5) {
    await env.DB.prepare("UPDATE sessions SET expires_at = ? WHERE token_hash = ?").bind(now() + SESSION_DAYS * 864e5, th).run();
    user.renew = sessionCookie(tok, SESSION_DAYS * 86400);
  }
  return user;
}

async function newSession(env, userId) {
  const token = rand(32);
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(await sha256(token), userId, now() + SESSION_DAYS * 864e5).run();
  return sessionCookie(token, SESSION_DAYS * 86400);
}

/** Fixed-window rate limit kept in D1. Returns true when the call is allowed. */
async function limit(env, key, max, windowMs) {
  const t = now();
  const row = await env.DB.prepare("SELECT count, window_start FROM attempts WHERE key = ?").bind(key).first();
  if (!row || t - row.window_start > windowMs) {
    await env.DB.prepare("INSERT OR REPLACE INTO attempts (key, count, window_start) VALUES (?, 1, ?)").bind(key, t).run();
    return true;
  }
  if (row.count >= max) return false;
  await env.DB.prepare("UPDATE attempts SET count = count + 1 WHERE key = ?").bind(key).run();
  return true;
}

async function readJson(req, maxBytes = 20000) {
  const ct = req.headers.get("content-type") || "";
  if (!ct.startsWith("application/json")) throw new Error("bad_content_type");
  const text = await req.text();
  if (text.length > maxBytes) throw new Error("too_large");
  return JSON.parse(text);
}

/* Reject cross-site state-changing requests (defence in depth on top of SameSite). */
function sameOrigin(req) {
  const o = req.headers.get("origin");
  if (!o) return true;
  try { return new URL(o).host === new URL(req.url).host; } catch { return false; }
}

const USER_RE = /^[A-Za-z0-9_]{3,20}$/;
const ip = (req) => req.headers.get("cf-connecting-ip") || "local";

/* ---------------- quiz generation ---------------- */
const CATS = ["science", "history", "geography", "sports", "music", "arts", "screen", "tech", "nature", "food", "language", "general"];
const Bi = z.object({ en: z.string(), pt: z.string() });
const QuizSchema = z.object({
  title: Bi,
  category: z.enum(CATS),
  questions: z.array(z.object({ q: Bi, a: z.array(Bi), c: z.number().int(), f: Bi, s: z.array(z.string()) })),
});
const LEVEL = ["easy (general public, well-known facts)", "medium (needs some knowledge of the topic)", "hard (for enthusiasts, specific but well-documented facts)"];

function cleanQuiz(raw) {
  const s = (o, n = 220) => ({ en: String(o?.en || "").trim().slice(0, n), pt: String(o?.pt || o?.en || "").trim().slice(0, n) });
  const qs = [];
  for (const q of raw.questions || []) {
    const a = (q.a || []).map((x) => s(x, 80));
    const c = q.c | 0;
    if (a.length !== 4 || c < 0 || c > 3 || !q.q?.en || a.some((x) => !x.en)) continue;
    qs.push({ q: s(q.q), a, c, f: s(q.f, 300), s: (Array.isArray(q.s) ? q.s : [q.s]).map((x) => String(x || "").trim().slice(0, 80)).filter(Boolean).slice(0, 3) });
  }
  return { title: s(raw.title, 100), cat: CATS.includes(raw.category) ? raw.category : "general", qs };
}

function quizPrompt(topic, n, diff) {
  return `You write questions for a live multiplayer quiz game.
Topic: ${JSON.stringify(topic)}
Difficulty: ${LEVEL[diff]}
Number of questions: ${n}

Rules:
- Every question must be factually correct and verifiable in reliable sources. If you are not sure of a fact, leave it out. Avoid facts that change often (records, current office holders) unless you state the year.
- Exactly one correct answer and three plausible but clearly wrong options. No "all/none of the above", no trick wording, no opinions.
- Questions under 120 characters, answers under 40 characters. Vary the question styles.
- "c" is the index (0-3) of the correct answer in "a"; spread correct answers across positions.
- Write every text in English (en) and European Portuguese (pt, pt-PT spelling).
- "f" is one short true sentence explaining the answer, shown after the reveal.
- "s" is a list of 3 short English search phrases (2-4 words each) for a real photograph that sets the scene WITHOUT showing, naming or hinting at the correct answer or any of the options. Go from specific to broad, and make the last one a very common subject that surely has photos (for "Which planet is largest?": "observatory telescope night", "night sky stars", "telescope"; never "Jupiter").
- "category" is the one category that fits the topic best.
Return exactly ${n} questions.`;
}

/* The same brief, for pasting into Claude on claude.ai: the person's own Claude writes the quiz. */
function chatPrompt(topic, n, diff) {
  return `${quizPrompt(topic, n, diff)}

Reply with only one JSON code block in exactly this shape, and nothing else:
{"title":{"en":"…","pt":"…"},"category":"one of: ${CATS.join(", ")}","questions":[{"q":{"en":"…","pt":"…"},"a":[{"en":"…","pt":"…"},{"en":"…","pt":"…"},{"en":"…","pt":"…"},{"en":"…","pt":"…"}],"c":0,"f":{"en":"…","pt":"…"},"s":["…","…","…"]}]}`;
}

/* Reads the quiz JSON out of a pasted Claude reply (code fences and surrounding text allowed). */
function parsePasted(raw) {
  const t = String(raw || "");
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return cleanQuiz(JSON.parse(t.slice(a, b + 1))); } catch { return null; }
}

async function writeQuiz(env, topic, n, diff) {
  if (env.MOCK_AI === "1") return mockQuiz(topic, n);
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const prompt = quizPrompt(topic, n, diff);
  const res = await client.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "medium", format: zodOutputFormat(QuizSchema) },
    messages: [{ role: "user", content: prompt }],
  });
  if (res.stop_reason === "refusal") throw new Error("refused");
  if (!res.parsed_output) throw new Error("no_output");
  return cleanQuiz(res.parsed_output);
}

function mockQuiz(topic, n) {
  const qs = [];
  for (let i = 0; i < n; i++) qs.push({ q: { en: `Sample question ${i + 1} about ${topic}?`, pt: `Pergunta de exemplo ${i + 1} sobre ${topic}?` }, a: [0, 1, 2, 3].map((k) => ({ en: `Option ${k + 1}`, pt: `Opção ${k + 1}` })), c: i % 4, f: { en: "Sample explanation.", pt: "Explicação de exemplo." }, s: ["night sky", "telescope"] });
  return { title: { en: `About ${topic}`, pt: `Sobre ${topic}` }, cat: "science", qs };
}

/* Photos are searched on Wikimedia Commons by the host's browser (Commons rate-limits shared
   server IPs), then saved here. Only Commons pages and upload.wikimedia.org files are accepted. */
function cleanImg(x) {
  const str = (v, n) => String(v || "").replace(/<[^>]*>/g, "").trim().slice(0, n);
  const url = str(x?.url, 600), page = str(x?.page, 600);
  if (!/^https:\/\/upload\.wikimedia\.org\/[^\s"'<>]+$/.test(url)) return null;
  if (!/^https:\/\/commons\.wikimedia\.org\/[^\s"'<>]+$/.test(page)) return null;
  return { url, page, by: str(x?.by, 120), lic: str(x?.lic, 60) };
}

/* ---------------- API ---------------- */
async function api(req, env, url) {
  const p = url.pathname;
  const m = req.method;
  if (m !== "GET" && m !== "HEAD" && !sameOrigin(req)) return err(403, "bad_origin");

  if (p === "/api/register" && m === "POST") {
    if (!(await limit(env, "reg:" + ip(req), 10, 3600e3))) return err(429, "rate_limited");
    const b = await readJson(req);
    const username = String(b.username || "").trim();
    const password = String(b.password || "");
    if (!USER_RE.test(username)) return err(400, "bad_username");
    if (password.length < 8 || password.length > 128) return err(400, "bad_password");
    const exists = await env.DB.prepare("SELECT 1 FROM users WHERE username = ?").bind(username).first();
    if (exists) return err(409, "username_taken");
    const id = crypto.randomUUID();
    const salt = rand(16);
    const hash = await hashPassword(password, salt);
    const av = Math.max(0, Math.min(AV_MAX, b.avatar | 0));
    await env.DB.batch([
      env.DB.prepare("INSERT INTO users (id, username, pass_hash, salt, iters, avatar, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, username, hash, salt, PBKDF2_ITERS, av, now()),
      env.DB.prepare("INSERT INTO stats (user_id) VALUES (?)").bind(id),
    ]);
    return json({ user: { id, username, avatar: av } }, 201, { "set-cookie": await newSession(env, id) });
  }

  if (p === "/api/login" && m === "POST") {
    const b = await readJson(req);
    const username = String(b.username || "").trim();
    const password = String(b.password || "");
    if (!(await limit(env, "login:" + ip(req), 20, 900e3)) || !(await limit(env, "loginu:" + username.toLowerCase(), 10, 900e3))) return err(429, "rate_limited");
    const u = await env.DB.prepare("SELECT id, username, avatar, pass_hash, salt, iters FROM users WHERE username = ?").bind(username).first();
    // Hash even when the user does not exist, so timing does not reveal which usernames exist.
    const h = await hashPassword(password, u?.salt || "AAAAAAAAAAAAAAAAAAAAAA", u?.iters || PBKDF2_ITERS);
    if (!u || !safeEqual(h, u.pass_hash)) return err(401, "bad_credentials");
    return json({ user: { id: u.id, username: u.username, avatar: u.avatar } }, 200, { "set-cookie": await newSession(env, u.id) });
  }

  if (p === "/api/logout" && m === "POST") {
    const tok = cookieOf(req, "sid");
    if (tok) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(tok)).run();
    return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
  }

  const user = await currentUser(req, env);

  if (p === "/api/me" && m === "GET") {
    if (!user) return json({ user: null });
    const { renew, ...pub } = user;
    const st = await env.DB.prepare("SELECT games, wins, answered, correct, points, best FROM stats WHERE user_id = ?").bind(user.id).first();
    return json({ user: pub, stats: st || {} }, 200, renew ? { "set-cookie": renew } : {});
  }
  if (p === "/api/me" && m === "PATCH") {
    if (!user) return err(401, "login_required");
    const b = await readJson(req);
    const av = Math.max(0, Math.min(AV_MAX, b.avatar | 0));
    await env.DB.prepare("UPDATE users SET avatar = ? WHERE id = ?").bind(av, user.id).run();
    return json({ user: { id: user.id, username: user.username, avatar: av } });
  }

  if (p === "/api/leaderboard" && m === "GET") {
    const r = await env.DB.prepare("SELECT u.username, u.avatar, s.points, s.wins, s.games FROM stats s JOIN users u ON u.id = s.user_id WHERE s.games > 0 ORDER BY s.points DESC LIMIT 20").all();
    return json({ rows: r.results });
  }

  if (p === "/api/quizzes" && m === "GET") {
    if (!user) return err(401, "login_required");
    const r = await env.DB.prepare("SELECT id, category, data, created_at FROM quizzes WHERE user_id = ? ORDER BY created_at DESC LIMIT 100").bind(user.id).all();
    return json({ quizzes: r.results.map((x) => ({ id: x.id, at: x.created_at, ...JSON.parse(x.data) })) });
  }
  const del = p.match(/^\/api\/quizzes\/([A-Za-z0-9-]{8,64})$/);
  const imgs = p.match(/^\/api\/quizzes\/([A-Za-z0-9-]{8,64})\/images$/);
  if (imgs && m === "PUT") {
    if (!user) return err(401, "login_required");
    const b = await readJson(req);
    const row = await env.DB.prepare("SELECT data FROM quizzes WHERE id = ? AND user_id = ?").bind(imgs[1], user.id).first();
    if (!row) return err(404, "quiz_not_found");
    const quiz = JSON.parse(row.data);
    for (const it of Array.isArray(b.imgs) ? b.imgs.slice(0, 30) : []) {
      const i = it?.i | 0, img = cleanImg(it);
      if (img && quiz.qs[i] && !quiz.qs[i].img) quiz.qs[i].img = img;
    }
    await env.DB.prepare("UPDATE quizzes SET data = ? WHERE id = ? AND user_id = ?").bind(JSON.stringify(quiz), imgs[1], user.id).run();
    return json({ quiz: { id: imgs[1], ...quiz } });
  }
  if (del && m === "DELETE") {
    if (!user) return err(401, "login_required");
    await env.DB.prepare("DELETE FROM quizzes WHERE id = ? AND user_id = ?").bind(del[1], user.id).run();
    return json({ ok: true });
  }

  if (p === "/api/config" && m === "GET") return json({ ai: env.MOCK_AI === "1" || !!env.ANTHROPIC_API_KEY });

  if (p === "/api/prompt" && m === "GET") {
    if (!user) return err(401, "login_required");
    const topic = String(url.searchParams.get("topic") || "").trim().slice(0, 120);
    const n = Math.max(3, Math.min(30, Number(url.searchParams.get("n")) | 0 || 10));
    const diff = Math.max(0, Math.min(2, Number(url.searchParams.get("diff")) | 0));
    if (!topic) return err(400, "bad_topic");
    return json({ prompt: chatPrompt(topic, n, diff) });
  }

  if (p === "/api/quizzes" && m === "POST") {
    if (!user) return err(401, "login_required");
    const b = await readJson(req, 200000);
    const topic = String(b.topic || "").trim().slice(0, 120);
    const n = Math.max(3, Math.min(30, b.n | 0 || 10));
    const diff = Math.max(0, Math.min(2, b.diff | 0));
    if (!topic) return err(400, "bad_topic");
    let quiz;
    if (typeof b.raw === "string") {
      // A quiz written by the person's own Claude on claude.ai and pasted here.
      if (!(await limit(env, "imp:" + user.id, 100, 86400e3))) return err(429, "rate_limited");
      quiz = parsePasted(b.raw);
      if (!quiz || quiz.qs.length < 2) return err(400, "bad_paste");
      quiz.qs = quiz.qs.slice(0, 30);
    } else {
      if (env.MOCK_AI !== "1" && !env.ANTHROPIC_API_KEY) return err(503, "ai_not_configured");
      if (!(await limit(env, "gen:" + user.id, 20, 86400e3))) return err(429, "rate_limited");
      try { quiz = await writeQuiz(env, topic, n, diff); } catch (e) { console.error("generation failed", e?.message); return err(502, "generation_failed"); }
      if (quiz.qs.length < 2) return err(502, "generation_failed");
    }
    quiz.topic = topic; quiz.diff = diff;
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO quizzes (id, user_id, category, data, created_at) VALUES (?, ?, ?, ?, ?)").bind(id, user.id, quiz.cat, JSON.stringify(quiz), now()).run();
    return json({ quiz: { id, at: now(), ...quiz } }, 201);
  }

  if (p === "/api/rooms" && m === "POST") {
    if (!user) return err(401, "login_required");
    if (!(await limit(env, "room:" + user.id, 30, 3600e3))) return err(429, "rate_limited");
    const b = await readJson(req);
    const qid = String(b.quizId || "");
    const row = await env.DB.prepare("SELECT data FROM quizzes WHERE id = ? AND user_id = ?").bind(qid, user.id).first();
    if (!row) return err(404, "quiz_not_found");
    const quizData = JSON.parse(row.data);
    const ALPH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    for (let tries = 0; tries < 5; tries++) {
      const bytes = crypto.getRandomValues(new Uint8Array(5));
      const code = [...bytes].map((x) => ALPH[x % ALPH.length]).join("");
      const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
      const r = await stub.fetch("https://room/init", { method: "POST", body: JSON.stringify({ code, quiz: quizData, host: { id: user.id, name: user.username, avatar: user.avatar } }) });
      if (r.status === 200) return json({ code });
    }
    return err(503, "try_again");
  }

  const ws = p.match(/^\/api\/rooms\/([A-Z0-9]{5})\/ws$/);
  if (ws && m === "GET") {
    if (req.headers.get("upgrade") !== "websocket") return err(426, "websocket_required");
    if (!sameOrigin(req)) return err(403, "bad_origin");
    const stub = env.ROOMS.get(env.ROOMS.idFromName(ws[1]));
    const h = new Headers();
    h.set("upgrade", "websocket");
    if (user) { h.set("x-user-id", user.id); h.set("x-user-name", user.username); }
    return stub.fetch("https://room/ws", { headers: h });
  }

  return err(404, "not_found");
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) {
      try { return await api(req, env, url); }
      catch (e) {
        if (e instanceof SyntaxError || e?.message === "bad_content_type" || e?.message === "too_large") return err(400, "bad_request");
        console.error(e);
        return err(500, "server_error");
      }
    }
    return env.ASSETS.fetch(req);
  },
};
