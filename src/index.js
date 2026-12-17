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
  const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
  const s = (o, n = 220) => ({ en: txt(o?.en, n), pt: txt(o?.pt || o?.en, n) });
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
- "s" is 3 titles of English Wikipedia articles whose main photo clearly matches what THIS question is about, WITHOUT showing or naming the correct answer or any option. Use concrete things straight from the question's subject: for a question about a ninja technique use "Ninja", "Shuriken", "Kunai"; for "Which planet is largest?" use "Telescope", "Night sky"; for a question about a university's history use that university's article and its city. For fiction (anime, films, games) use the real-world things the question is about, never side details of the story such as a character's favourite food. Most specific first; the last one a very common subject.
- "category" is the one category that fits the topic best.
Return exactly ${n} questions.`;
}

/* Reads a quiz out of text pasted from any AI chat (code fences and surrounding text allowed).
   Only the known text fields survive cleanQuiz: links, HTML-looking fields and anything else are dropped. */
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
  if (!/^https:\/\/(commons\.wikimedia|en\.wikipedia|pt\.wikipedia)\.org\/[^\s"'<>]+$/.test(page)) return null;
  return { url, page, by: str(x?.by, 120), lic: str(x?.lic, 60) };
}

/* ---------- music quizzes: real songs only, checked on Deezer (free 30 s previews, no key) ---------- */
const MUS_MAX = 10; // Deezer lookups per song, within the Worker's subrequest budget
const okCover = (u) => (typeof u === "string" && /^https:\/\/[a-z0-9-]+\.dzcdn\.net\/[^\s"'<>]+$/.test(u) ? u : null);
const okPreview = (u) => (typeof u === "string" && /^https:\/\/[a-z0-9-]+\.dzcdn\.net\/[^\s"'<>]+$/.test(u) ? u : null);
const mshuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mclean = (v, n) => String(v ?? "").replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, n);
const norm = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/\(.*?\)|\[.*?\]/g, " ").replace(/ - .*$/, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
function dzClient(limitCalls = 45) {
  let n = 0;
  // No edge caching: Deezer reports errors (such as its rate limit) with HTTP 200, which must not be cached.
  const call = async (path) => {
    for (let tries = 0; tries < 3; tries++) {
      if (++n > limitCalls) return null;
      try {
        const r = await fetch("https://api.deezer.com" + path, { headers: { accept: "application/json" } });
        const d = r.ok ? await r.json() : null;
        if (d && !d.error) return d;
        call.err = d?.error ? `${d.error.code} ${d.error.message}` : `http ${r.status}`;
        if (d?.error && d.error.code !== 4 && d.error.code !== 700) return null; // 4 = too many requests, 700 = busy: try again
      } catch (e) { call.err = String(e?.message || e); }
      await new Promise((ok) => setTimeout(ok, 400 * (tries + 1)));
    }
    return null;
  };
  return call;
}
// "Title — Artist", kept short: long classical titles lose the composer prefix and the middle.
function songLabel(o) {
  let ti = o.title.length > 45 ? o.title.replace(/^[^:]{2,40}:\s*/, "") : o.title;
  if (ti.length > 52) ti = ti.slice(0, 50).trimEnd() + "…";
  return `${ti} — ${o.artist}`.slice(0, 90);
}
function trackOut(t) {
  const pv = okPreview(t?.preview);
  if (!t || !t.id || !pv || !t.artist?.name) return null;
  return { id: Number(t.id), title: mclean(t.title_short || t.title, 80), artist: mclean(t.artist.name, 60), aid: Number(t.artist.id) || 0, cover: okCover(t.album?.cover_medium), pv };
}
async function findTrack(dz, artist, title) {
  const A = norm(artist), T = norm(title);
  if (!A || !T) return null;
  const same = (t) => {
    const ta = norm(t.artist?.name), tt = norm(t.title_short || t.title);
    return ta && tt && (ta === A || ta.includes(A) || A.includes(ta)) && (tt === T || tt.startsWith(T + " ") || T.startsWith(tt + " "));
  };
  for (const q of [`artist:"${artist}" track:"${title}"`, `${artist} ${title}`]) {
    const d = await dz("/search?limit=15&q=" + encodeURIComponent(q));
    const t = (d?.data || []).find((x) => x.preview && same(x));
    if (t) return trackOut(t);
  }
  return null;
}
// A wrong option must not share the answer's title (covers, remixes, "2025" versions).
const sameSong = (o, t) => { const a = norm(o.title), b = norm(t.title); return a === b || a.startsWith(b + " ") || b.startsWith(a + " "); };
// Wrong options that are still real songs: tracks by similar artists (Deezer's artist radio).
async function similarTracks(dz, t, avoid, n) {
  const out = [];
  const d = await dz(`/artist/${t.aid}/radio?limit=50`);
  for (const x of mshuffle(d?.data || [])) {
    const o = trackOut(x);
    if (o && !avoid.has(o.aid) && !sameSong(o, t)) { avoid.add(o.aid); out.push(o); if (out.length >= n) break; }
  }
  return out;
}
/* songs: [{id}] (picked in the editor) or [{artist,title,wrong:[{artist,title}]}] (from an AI).
   A song that Deezer does not have is left out, so every answer is a real, released song. */
async function buildMusic(songs) {
  const dz = dzClient();
  const qs = [], used = new Set();
  for (const it of (Array.isArray(songs) ? songs : []).slice(0, MUS_MAX)) {
    const id = Number(it?.id);
    const t = Number.isInteger(id) && id > 0 ? trackOut(await dz("/track/" + id, 600)) : await findTrack(dz, mclean(it?.artist, 100), mclean(it?.title, 150));
    const key = t && norm(t.artist) + "|" + norm(t.title);
    if (!t || used.has(t.id) || used.has(key)) continue;
    used.add(t.id); used.add(key);
    const avoid = new Set([t.aid]), wrong = [];
    const ws = Array.isArray(it?.wrong) ? it.wrong.slice(0, 3) : [];
    for (const o of await Promise.all(ws.map((w) => findTrack(dz, mclean(w?.artist, 100), mclean(w?.title, 150))))) {
      if (o && !avoid.has(o.aid) && !used.has(o.id) && !sameSong(o, t)) { avoid.add(o.aid); wrong.push(o); }
    }
    if (wrong.length < 3) wrong.push(...(await similarTracks(dz, t, avoid, 3 - wrong.length)));
    if (wrong.length < 3) continue;
    const c = Math.floor(Math.random() * 4), opts = [...wrong.slice(0, 3)];
    opts.splice(c, 0, t);
    qs.push({ q: { en: "Which song is this?", pt: "Que música é esta?" }, a: opts.map((o) => ({ en: songLabel(o) })), c, f: { en: "" }, mu: { id: t.id, cover: t.cover } });
  }
  return qs;
}
async function openRoom(env, user, quizData) {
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

// Deezer's own radios where they exist (a new random mix on every call); otherwise big playlists whose
// title names the decade or style.
const MUSIC_PRESETS = {
  "70s": { radio: 38295, t: { en: "70s hits", pt: "Êxitos dos anos 70" } },
  "80s": { radio: 38305, t: { en: "80s hits", pt: "Êxitos dos anos 80" } },
  "90s": { q: "90s hits", re: /^(the )?(19)?90'?s\b/i, t: { en: "90s hits", pt: "Êxitos dos anos 90" } },
  "00s": { q: "2000s hits", re: /^(the )?(20)?00'?s\b|^2000s?\b/i, t: { en: "2000s hits", pt: "Êxitos dos anos 2000" } },
  "10s": { q: "2010s hits", re: /^(the )?(20)?10'?s\b|^2010s?\b/i, t: { en: "2010s hits", pt: "Êxitos dos anos 2010" } },
  "20s": { radio: 31061, t: { en: "2020s hits", pt: "Êxitos dos anos 2020" } },
  pop: { radio: 42062, t: { en: "Pop", pt: "Pop" } },
  hiphop: { radio: 30991, t: { en: "Hip hop", pt: "Hip hop" } },
  rock: { radio: 37031, t: { en: "Rock", pt: "Rock" } },
  metal: { q: "metal classics", re: /^metal classics$/i, t: { en: "Metal", pt: "Metal" } },
  classical: { radio: 30661, t: { en: "Classical", pt: "Clássica" } },
  pt: { q: "musica portuguesa", re: /m[uú]sica portuguesa|portug/i, t: { en: "Portuguese music", pt: "Música portuguesa" } },
};
/* A random set of songs; the wrong options come from the same mix, so they share the era or genre. */
async function presetMusic(pre, n) {
  const dz = dzClient(8);
  let tracks = [];
  if (pre.radio) {
    const [a, b] = await Promise.all([dz(`/radio/${pre.radio}/tracks?limit=100`), dz(`/radio/${pre.radio}/tracks?limit=100`)]);
    tracks = [...(a?.data || []), ...(b?.data || [])];
  } else {
    const s = await dz("/search/playlist?limit=25&q=" + encodeURIComponent(pre.q));
    const ok = (s?.data || []).filter((x) => pre.re.test(String(x.title || "").trim()) && x.nb_tracks >= 40 && x.nb_tracks <= 1500);
    const pick = mshuffle(ok.slice(0, 5))[0];
    if (!pick) return [];
    tracks = (await dz(`/playlist/${Number(pick.id)}/tracks?limit=300`))?.data || [];
  }
  const pool = [], seen = new Set();
  for (const x of mshuffle(tracks)) {
    const o = trackOut(x), key = o && norm(o.artist) + "|" + norm(o.title);
    if (o && !seen.has(key)) { seen.add(key); pool.push(o); }
  }
  const qs = [], usedArtist = new Set();
  for (const t of pool) {
    if (qs.length >= n) break;
    if (usedArtist.has(t.aid)) continue;
    const avoid = new Set([t.aid]), wrong = [];
    for (const o of mshuffle(pool.slice())) {
      if (wrong.length >= 3) break;
      if (!avoid.has(o.aid) && !sameSong(o, t)) { avoid.add(o.aid); wrong.push(o); }
    }
    if (wrong.length < 3) continue;
    usedArtist.add(t.aid);
    const c = Math.floor(Math.random() * 4), opts = [...wrong];
    opts.splice(c, 0, t);
    qs.push({ q: { en: "Which song is this?", pt: "Que música é esta?" }, a: opts.map((o) => ({ en: songLabel(o) })), c, f: { en: "" }, mu: { id: t.id, cover: t.cover, pv: t.pv } });
  }
  return qs;
}
function parseMusicPaste(raw) {
  const t = String(raw || ""), a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { const j = JSON.parse(t.slice(a, b + 1)); return Array.isArray(j?.songs) ? j : null; } catch { return null; }
}

/* Uploaded photos: only real JPEG, PNG or WebP files, recognised by their first bytes. */
const IMG_PATH = /^\/api\/img\/([0-9a-f-]{36})$/;
function sniffImage(b) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

/* Photos on a quiz the person wrote or edited: their own uploads, or Wikimedia Commons photos.
   Every question must be valid so photos line up; anything else is dropped. Marks the quiz as hand-made. */
async function attachImgs(env, user, raw, quiz) {
  const rq = Array.isArray(raw?.questions) ? raw.questions : [];
  if (rq.length !== quiz.qs.length) return false;
  quiz.manual = true;
  const urlOf = (v) => (typeof v === "string" ? v : typeof v?.url === "string" ? v.url : "");
  const want = rq.map((q) => urlOf(q?.img).match(IMG_PATH)?.[1] || null);
  const ids = [...new Set(want.filter(Boolean))];
  const mine = new Set();
  if (ids.length) {
    const r = await env.DB.prepare(`SELECT id FROM images WHERE user_id = ? AND id IN (${ids.map(() => "?").join(",")})`).bind(user.id, ...ids).all();
    r.results.forEach((x) => mine.add(x.id));
  }
  rq.forEach((q, i) => {
    if (want[i]) { if (mine.has(want[i])) quiz.qs[i].img = { url: "/api/img/" + want[i] }; }
    else if (q?.img && typeof q.img === "object") { const w = cleanImg(q.img); if (w) quiz.qs[i].img = w; }
  });
  return true;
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
    // Every quiz is shared with everyone; only its creator can edit or delete it.
    const r = await env.DB.prepare("SELECT q.id, q.user_id, q.data, q.created_at, u.username FROM quizzes q JOIN users u ON u.id = q.user_id ORDER BY q.created_at DESC LIMIT 500").all();
    return json({ quizzes: r.results.map((x) => ({ ...JSON.parse(x.data), id: x.id, at: x.created_at, by: x.username, mine: x.user_id === user.id })) });
  }
  const del = p.match(/^\/api\/quizzes\/([A-Za-z0-9-]{8,64})$/);
  const imgs = p.match(/^\/api\/quizzes\/([A-Za-z0-9-]{8,64})\/images$/);
  if (imgs && m === "PUT") {
    if (!user) return err(401, "login_required");
    const b = await readJson(req);
    // Anyone may fill in missing Wikimedia photos (never replace one), since quizzes are shared.
    if (!(await limit(env, "fill:" + user.id, 500, 86400e3))) return err(429, "rate_limited");
    const row = await env.DB.prepare("SELECT data FROM quizzes WHERE id = ?").bind(imgs[1]).first();
    if (!row) return err(404, "quiz_not_found");
    const quiz = JSON.parse(row.data);
    for (const it of Array.isArray(b.imgs) ? b.imgs.slice(0, 30) : []) {
      const i = it?.i | 0, img = cleanImg(it);
      if (img && quiz.qs[i] && !quiz.qs[i].img) quiz.qs[i].img = img;
    }
    await env.DB.prepare("UPDATE quizzes SET data = ? WHERE id = ?").bind(JSON.stringify(quiz), imgs[1]).run();
    return json({ quiz: { ...quiz, id: imgs[1] } });
  }
  // Edit a quiz: only its creator, and only with their own uploads or Wikimedia Commons photos.
  if (del && m === "PUT") {
    if (!user) return err(401, "login_required");
    const row = await env.DB.prepare("SELECT data FROM quizzes WHERE id = ? AND user_id = ?").bind(del[1], user.id).first();
    if (!row) return err(404, "quiz_not_found");
    if (JSON.parse(row.data).kind === "music") return err(400, "bad_request");
    const b = await readJson(req, 150000);
    if (!(await limit(env, "imp:" + user.id, 100, 86400e3))) return err(429, "rate_limited");
    let quiz;
    try { quiz = cleanQuiz(b.quiz); } catch { quiz = null; }
    if (!quiz || quiz.qs.length < 1 || quiz.qs.length > 30 || !(await attachImgs(env, user, b.quiz, quiz))) return err(400, "bad_paste");
    const old = JSON.parse(row.data);
    quiz.topic = old.topic; quiz.diff = old.diff;
    const data = JSON.stringify(quiz);
    const gone = [...new Set([...row.data.matchAll(/\/api\/img\/([0-9a-f-]{36})/g)].map((x) => x[1]))].filter((id) => !data.includes(id));
    const st = [env.DB.prepare("UPDATE quizzes SET data = ?, category = ? WHERE id = ? AND user_id = ?").bind(data, quiz.cat, del[1], user.id)];
    if (gone.length) st.push(env.DB.prepare(`DELETE FROM images WHERE user_id = ? AND id IN (${gone.map(() => "?").join(",")})`).bind(user.id, ...gone));
    await env.DB.batch(st);
    return json({ quiz: { id: del[1], at: now(), ...quiz } });
  }
  if (del && m === "DELETE") {
    if (!user) return err(401, "login_required");
    const row = await env.DB.prepare("SELECT data FROM quizzes WHERE id = ? AND user_id = ?").bind(del[1], user.id).first();
    if (!row) return err(404, "quiz_not_found");
    const ids = row ? [...new Set([...row.data.matchAll(/\/api\/img\/([0-9a-f-]{36})/g)].map((x) => x[1]))] : [];
    const st = [env.DB.prepare("DELETE FROM quizzes WHERE id = ? AND user_id = ?").bind(del[1], user.id)];
    if (ids.length) st.push(env.DB.prepare(`DELETE FROM images WHERE user_id = ? AND id IN (${ids.map(() => "?").join(",")})`).bind(user.id, ...ids));
    await env.DB.batch(st);
    return json({ ok: true });
  }

  if (p === "/api/img" && m === "POST") {
    if (!user) return err(401, "login_required");
    if (!(await limit(env, "img:" + user.id, 300, 86400e3))) return err(429, "rate_limited");
    const b = await readJson(req, 1100000);
    const mt = String(b.data || "").match(/^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!mt) return err(400, "bad_image");
    let bytes;
    try { bytes = Uint8Array.from(atob(mt[1]), (c) => c.charCodeAt(0)); } catch { return err(400, "bad_image"); }
    const mime = sniffImage(bytes);
    if (!mime || bytes.length > 800000) return err(400, "bad_image");
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO images (id, user_id, mime, data, created_at) VALUES (?, ?, ?, ?, ?)").bind(id, user.id, mime, bytes, now()).run();
    return json({ url: "/api/img/" + id }, 201);
  }
  const im = p.match(IMG_PATH);
  if (im && m === "GET") {
    const row = await env.DB.prepare("SELECT mime, data FROM images WHERE id = ?").bind(im[1]).first();
    if (!row) return err(404, "not_found");
    return new Response(new Uint8Array(row.data), { headers: { "content-type": row.mime, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
  }

  if (p === "/api/config" && m === "GET") return json({ ai: env.MOCK_AI === "1" || !!env.ANTHROPIC_API_KEY });

  // Music quiz: from a pasted AI answer ({raw}) or from songs picked in the editor ({title, songs:[{id}]}).
  if (p === "/api/quizzes/music" && m === "POST") {
    if (!user) return err(401, "login_required");
    if (!(await limit(env, "imp:" + user.id, 100, 86400e3))) return err(429, "rate_limited");
    const b = await readJson(req);
    const src = typeof b.raw === "string" ? parseMusicPaste(b.raw.slice(0, 150000)) : b;
    if (!src) return err(400, "bad_paste");
    const qs = await buildMusic(src.songs);
    if (qs.length < 3) return err(400, "few_songs");
    const tt = src.title && typeof src.title === "object" ? src.title : { en: src.title };
    const title = { en: mclean(tt.en || tt.pt || b.topic || "Music quiz", 100) };
    if (tt.pt) title.pt = mclean(tt.pt, 100);
    const quiz = { title, cat: "music", kind: "music", manual: true, topic: mclean(b.topic || title.en, 120), diff: [0, 1, 2].includes(b.diff) ? b.diff : 1, qs };
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO quizzes (id, user_id, category, data, created_at) VALUES (?, ?, ?, ?, ?)").bind(id, user.id, "music", JSON.stringify(quiz), now()).run();
    return json({ quiz: { ...quiz, id, at: now() } }, 201);
  }
  if (p === "/api/music/search" && m === "GET") {
    if (!user) return err(401, "login_required");
    if (!(await limit(env, "ms:" + user.id, 300, 3600e3))) return err(429, "rate_limited");
    const q = mclean(url.searchParams.get("q"), 100);
    if (!q) return json({ tracks: [] });
    const dz = dzClient(3), d = await dz("/search?limit=12&q=" + encodeURIComponent(q));
    if (!d) return json({ tracks: [], busy: true, why: dz.err || "" });
    const seen = new Set(); // the same song often comes in several releases: keep one
    return json({ tracks: (d.data || []).map(trackOut).filter((t) => t && !seen.has(norm(t.artist) + "|" + norm(t.title)) && seen.add(norm(t.artist) + "|" + norm(t.title))).map(({ aid, ...t }) => t) });
  }

  if (p === "/api/quizzes" && m === "POST") {
    if (!user) return err(401, "login_required");
    const b = await readJson(req, 150000);
    const topic = String(b.topic || "").trim().slice(0, 120);
    const n = Math.max(3, Math.min(30, b.n | 0 || 10));
    const diff = Math.max(0, Math.min(2, b.diff | 0));
    if (!topic) return err(400, "bad_topic");
    let quiz;
    if (typeof b.raw === "string" || (b.quiz && typeof b.quiz === "object")) {
      // Written by the person: pasted from their own AI chat, or made in the manual editor.
      if (!(await limit(env, "imp:" + user.id, 100, 86400e3))) return err(429, "rate_limited");
      quiz = typeof b.raw === "string" ? parsePasted(b.raw) : (() => { try { return cleanQuiz(b.quiz); } catch { return null; } })();
      if (!quiz || quiz.qs.length < 1) return err(400, "bad_paste");
      quiz.qs = quiz.qs.slice(0, 30);
      if (b.quiz && typeof b.raw !== "string") {
        if (!(await attachImgs(env, user, b.quiz, quiz))) return err(400, "bad_paste");
      }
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

  // Ready-made music quizzes (decades, genres, Portuguese): fresh songs from a Deezer playlist each time, not saved.
  if (p === "/api/rooms/music" && m === "POST") {
    if (!user) return err(401, "login_required");
    if (!(await limit(env, "room:" + user.id, 30, 3600e3))) return err(429, "rate_limited");
    const b = await readJson(req);
    const pre = MUSIC_PRESETS[String(b.key || "")];
    if (!pre) return err(400, "bad_request");
    const qs = await presetMusic(pre, 10);
    if (qs.length < 3) return err(503, "music_unavailable");
    return openRoom(env, user, { title: pre.t, cat: "music", kind: "music", manual: true, diff: 1, qs });
  }

  if (p === "/api/rooms" && m === "POST") {
    if (!user) return err(401, "login_required");
    if (!(await limit(env, "room:" + user.id, 30, 3600e3))) return err(429, "rate_limited");
    const b = await readJson(req);
    const qid = String(b.quizId || "");
    const row = await env.DB.prepare("SELECT data FROM quizzes WHERE id = ?").bind(qid).first();
    if (!row) return err(404, "quiz_not_found");
    const quizData = JSON.parse(row.data);
    if (quizData.kind === "music") {
      // Deezer preview links expire, so fresh ones are fetched for every room.
      const dz = dzClient(MUS_MAX * 2 + 10);
      const fresh = await Promise.all(quizData.qs.map((q) => dz("/track/" + Number(q.mu?.id), 0)));
      quizData.qs = quizData.qs.map((q, i) => ({ ...q, mu: { ...q.mu, pv: okPreview(fresh[i]?.preview) } })).filter((q) => q.mu.pv);
      if (!quizData.qs.length) return err(503, "music_unavailable");
    }
    return openRoom(env, user, quizData);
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
