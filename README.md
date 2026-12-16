# Quizzo — live quiz rooms

Make a quiz on any topic with Claude and play it live with friends using a 5-letter room code.

- **Accounts:** username + password; you stay signed in until you log out. Passwords are hashed with PBKDF2-SHA256 (100 000 rounds, random salt). Sessions are random tokens stored only as SHA-256 hashes, sent in an `HttpOnly; Secure; SameSite=Lax` cookie. Login and sign-up are rate-limited, cross-site requests are rejected, and a strict Content-Security-Policy is set in `public/_headers`.
- **Stats:** games, wins, accuracy, points and best game are saved for every signed-in player when a game ends. Guests can play with just a name.
- **Online play:** each room is a Cloudflare Durable Object holding the answers and the clock, so scoring happens on the server and players can't cheat. Players reconnect to their seat if their connection drops.
- **Quizzes:** written by Claude (`claude-opus-5-5`) in English and European Portuguese. Each question gets a real photo from Wikimedia Commons, found with a search phrase that never names the answer, with credit shown.
- **History:** quizzes are saved per account and grouped by category.

## Run locally

```bash
npm install
echo 'MOCK_AI = "1"' > .dev.vars   # sample questions, no API key needed
npm run db:init:local
npm run dev                         # http://localhost:8787
```

## Deploy to Cloudflare

```bash
npx wrangler login
npx wrangler d1 create quiz-rooms         # copy database_id into wrangler.toml
npm run db:init
npx wrangler secret put ANTHROPIC_API_KEY # key from https://console.anthropic.com
npm run deploy
```

`claude-artifact/` holds the earlier single-file version that runs as a claude.ai artifact.

## Credits

- Avatars: [DiceBear](https://www.dicebear.com) (MIT) with the "Big Smile" style by [Ashley Seo](http://www.ashleyseo.com/), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). After changing `client/avatar.js`, rebuild with `npm run build:vendor`.
- Question photos: [Wikimedia Commons](https://commons.wikimedia.org), credited on each photo.

## Adding a quiz to an account

Without `ANTHROPIC_API_KEY`, the site doesn't write quizzes itself and "Create room" opens the person's saved quizzes. Quizzes can be written elsewhere (for example by Claude in a chat) and added with:

```
node scripts/add-quiz.mjs <username> quiz.json          # live site
node scripts/add-quiz.mjs <username> quiz.json --local  # wrangler dev
```

The file format is described at the top of `scripts/add-quiz.mjs`.
