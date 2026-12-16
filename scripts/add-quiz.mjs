#!/usr/bin/env node
/* Adds a quiz written outside the site (for example by Claude in a chat) to a user's account.
   Usage: node scripts/add-quiz.mjs <username> <quiz.json> [--local]
   quiz.json: {"title":{"en","pt"},"category":"history","topic":"…","diff":0-2,
               "questions":[{"q":{"en","pt"},"a":[4 × {"en","pt"}],"c":0-3,"f":{"en","pt"},"s":["photo search", …]}]}
   Photos are looked up on Wikimedia Commons; any it can't find are filled in by the host's browser. */
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

const [user, file, flag] = process.argv.slice(2);
if (!user || !file) { console.error("usage: node scripts/add-quiz.mjs <username> <quiz.json> [--local]"); process.exit(1); }
const where = flag === "--local" ? "--local" : "--remote";
const CATS = ["science", "history", "geography", "sports", "music", "arts", "screen", "tech", "nature", "food", "language", "general"];

const raw = JSON.parse(readFileSync(file, "utf8"));
const bi = (o, n = 220) => ({ en: String(o?.en || "").trim().slice(0, n), pt: String(o?.pt || o?.en || "").trim().slice(0, n) });
const qs = [];
for (const q of raw.questions || []) {
  const a = (q.a || []).map((x) => bi(x, 80)), c = q.c | 0;
  if (a.length !== 4 || c < 0 || c > 3 || !q.q?.en || a.some((x) => !x.en)) { console.error("skipped invalid question:", q.q?.en); continue; }
  qs.push({ q: bi(q.q), a, c, f: bi(q.f, 300), s: (Array.isArray(q.s) ? q.s : [q.s]).map((x) => String(x || "").trim().slice(0, 80)).filter(Boolean).slice(0, 3) });
}
if (qs.length < 2) { console.error("need at least 2 valid questions"); process.exit(1); }
const quiz = { title: bi(raw.title, 100), cat: CATS.includes(raw.category) ? raw.category : "general", qs: qs.slice(0, 30), topic: String(raw.topic || raw.title?.en || "").slice(0, 120), diff: Math.max(0, Math.min(2, raw.diff | 0)) };

/* photos */
const UA = "QuizRooms/1.0 (https://quiz-rooms.quizzo.workers.dev)";
const strip = (h) => String(h || "").replace(/<[^>]*>/g, "").trim().slice(0, 120);
async function search(term) {
  const u = new URL("https://commons.wikimedia.org/w/api.php");
  Object.entries({ action: "query", format: "json", generator: "search", gsrsearch: `${term} filemime:image/jpeg`, gsrnamespace: "6", gsrlimit: "8", prop: "imageinfo", iiprop: "url|extmetadata|size", iiurlwidth: "1280" }).forEach(([k, v]) => u.searchParams.set(k, v));
  try {
    const r = await fetch(u, { headers: { "user-agent": UA } });
    if (!r.ok) return [];
    const d = await r.json();
    return Object.values(d?.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).map((p) => p.imageinfo?.[0])
      .filter((x) => x?.thumburl?.startsWith("https://upload.wikimedia.org/") && x.width >= 640 && x.width >= x.height * 0.9)
      .map((x) => ({ url: x.thumburl, page: x.descriptionurl, by: strip(x.extmetadata?.Artist?.value), lic: strip(x.extmetadata?.LicenseShortName?.value) }));
  } catch { return []; }
}
const used = new Set();
let found = 0;
for (const q of quiz.qs) {
  for (const term of q.s) {
    const pick = (await search(term)).find((x) => !used.has(x.url));
    if (pick) { q.img = pick; used.add(pick.url); found++; break; }
  }
}

const sql = (v) => "'" + String(v).replace(/'/g, "''") + "'";
const d1 = (args) => {
  const out = execFileSync("npx", ["wrangler", "d1", "execute", "quiz-rooms", where, "--json", ...args], { encoding: "utf8", env: { ...process.env, WRANGLER_HIDE_BANNER: "true", WRANGLER_SEND_METRICS: "false" } });
  return JSON.parse(out.slice(out.indexOf("[")))[0]?.results || [];
};
const owner = d1(["--command", `SELECT id FROM users WHERE username = ${sql(user)} COLLATE NOCASE`])[0];
if (!owner) { console.error(`no user named ${user}`); process.exit(1); }
const id = randomUUID();
const dir = mkdtempSync(join(tmpdir(), "quiz-"));
writeFileSync(join(dir, "add.sql"), `INSERT INTO quizzes (id, user_id, category, data, created_at) VALUES (${sql(id)}, ${sql(owner.id)}, ${sql(quiz.cat)}, ${sql(JSON.stringify(quiz))}, ${Date.now()});`);
d1(["--file", join(dir, "add.sql")]);
console.log(`added "${quiz.title.en}" (${quiz.qs.length} questions, ${found} photos) for ${user}: ${id}`);
