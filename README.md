# Domino React

React rebuild of the Domino game: Egyptian dominoes and All Fives, 2 or 4 players, offline PWA, online rooms.

Live build (this repo, GitHub Pages): https://ahmedmohamed33313.github.io/domino-react/

## What is in here

The site files at the repo root are the production build (`index.html`, `index-*.js`, `index-*.css`, icons, manifest, service worker). They are generated, not hand-written. The React source is in `app/`.

Features:

- Two rule sets: Egyptian (block game, no scoring) and All Fives (fives scoring, 2 or 4 players, teams in 4-player)
- Bot opponent with easy and normal difficulty
- Online: create a room with a 5-character code, join by code, quick match, lobby with seats, reconnect, forfeit
- Voice chat in online rooms (WebRTC), with mic mute. This published demo ships without TURN, so the mic button is disabled and labelled; see below.
- Emoji reactions during a game
- 5 table themes, 4 tile palettes, light mode
- Arabic and English, full RTL support
- Tutorial and rules screens, local stats, sound effects
- Offline PWA: installs and plays offline after the first load

## Configuration

Copy `.env.example` to `.env.local` and fill what you need. Nothing is required to run the game offline or against the bot.

| Variable | What it does | Required |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL used for online rooms (Realtime broadcast for game state and room codes) | Only for online play |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key (public by design, safe to ship in a client bundle) | Only for online play |
| `VITE_TURN_API_URL` | URL that returns short-lived TURN credentials as JSON (`{urls, username, credential}`) | Only for voice on strict networks |
| `VITE_TURN_URLS` | Static TURN URL list, comma separated (`turn:host:3478?transport=udp`) | Alternative to the API URL |
| `VITE_TURN_USERNAME` | Static TURN username | With `VITE_TURN_URLS` |
| `VITE_TURN_CREDENTIAL` | Static TURN credential | With `VITE_TURN_URLS` |

Online play works with the two Supabase values only. The game never needs TURN: TURN is only for the voice channel, when both players sit behind strict carrier NAT.

## TURN, without committing a secret

The browser bundle is public. Any TURN credential baked into a static build can be read by anyone, so do not commit one.

Two safe options:

1. **Ephemeral credentials from a small server** (recommended). Run a tiny endpoint that mints short-lived credentials from your TURN provider's API and returns `{urls, username, credential}`. Set `VITE_TURN_API_URL` to it. The repo contains `server/turn-proxy.js` for exactly this: it reads the provider API key from its own environment, never from the bundle.
2. **Build-time secret**. Set `VITE_TURN_URLS` / `VITE_TURN_USERNAME` / `VITE_TURN_CREDENTIAL` only in the machine that builds the site (`.env.local`, gitignored). Anyone who can read the published bundle can reuse that credential, so use a dedicated free-tier key with a low quota, and rotate it if it leaks.

Fallback when TURN is not configured: the app uses public STUN servers only. Online play and the bot keep working; voice will connect on most home networks and can fail on mobile carrier networks. The lobby shows whether a relay is configured.

The published build in this repo is STUN-only on purpose: no TURN key is in it, and the lobby shows the mic as unavailable rather than pretending it works. The public free relay (Open Relay Project) was tested and returned no relay candidate, so it is not wired in.

## Build and deploy

```bash
npm install
npm run build          # normal build, assets under assets/
npm run build:deploy   # flat build (dist-flat/), every file at the site root
```

`npm run build:deploy` exists because the published site is uploaded file-by-file without folders. Deploying with GitHub Actions or `git push` can use the normal build.

To publish from scratch on a free host:

1. Build with the env values you want baked in.
2. Push the contents of the build folder to a public repo.
3. Repo Settings, Pages, Source: Deploy from a branch, branch `main`, folder `/ (root)`.

## Known gaps in this build

- Voice chat is wired and reads ICE servers from configuration, but has not been tested across real carrier networks.
- The 4-player board can run past the left edge on a narrow phone in a long round.
- Not included: accounts (Google or email), friends, leaderboard, XP/levels/daily gift/achievements, ads, Android or Windows packages.
