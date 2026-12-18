# Reelhouse

A Netflix-style streaming platform built with Next.js (App Router), Tailwind CSS,
TypeScript and SQLite. Every title that plays is a real film or show that may be
streamed legally: public domain in the United States, or Creative Commons. It uses
no streaming-service assets, no DRM bypassing and no unauthorised sources.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000, create an account, pick a profile. Production:
`npm run build && npm start`.

Checks: `npm run typecheck`, `npm run lint`, `npm run check:sources` (checks every
video and subtitle file is reachable right now).

## What's in it

- **Accounts and profiles.** Email and password (scrypt-hashed), httpOnly session
  cookie, up to 5 profiles. Kids profiles only see G and PG titles. Each profile
  has preferences: autoplay previews, subtitle language.
- **Catalogue.** 28 titles: 25 films (Charade, His Girl Friday, Night of the
  Living Dead, The General, Nosferatu, Sintel, documentaries and more) and 3
  series (Fleischer Superman, Caminandes, The Beverly Hillbillies). Real metadata:
  directors and IDs from Wikidata, runtimes from the files, posters from Wikimedia
  Commons, backdrops are frames from the films. Top 10 uses real Internet Archive
  view counts.
- **Browse.** Hero with muted preview, Continue Watching, Top Picks, Because You
  Watched, Trending on Reelhouse, Top 10, Recently Added, My List, genre rows,
  hover cards, details modal, full-text search (titles, people, genres, synopses).
- **Details.** Synopsis, cast, director, rating, episodes, More Like This, and
  where the video comes from: provider, licence and reason, source page, and a
  live availability check.
- **Player.** MP4, HLS (hls.js) and DASH (dash.js). Quality, audio track and
  subtitle menus, speed, ±10 s, volume, full screen, scrubbing, resume, next
  episode, automatic fallback to a backup source, error and loading states.
  Keys: Space/K, ←/→, ↑/↓, F, M, C, Esc.
- **Personal data in the database:** watchlist, ratings, progress, history.
  Recommendations are worked out from each profile's own viewing and ratings.
- **Current popular films (optional).** With a TMDB key, a row of what's popular
  now appears. These can't be streamed here, so they show the official trailer and
  where to watch them legally in your region (JustWatch data via TMDB). Built but
  not tested against the live TMDB API.

## How it fits together

```
content/catalog.json          the content manifest: titles, metadata, sources, licences
src/server/db.ts              SQLite (better-sqlite3): titles + FTS5 search, users,
                              sessions, profiles, watchlist, ratings, progress, history,
                              availability checks
src/server/catalog/           load + validate manifests, sync them into the DB, read the catalogue
src/server/providers/         provider registry
  internet-archive.ts           playback: archive.org files
  direct.ts                     playback: HLS/DASH/MP4 URLs from rights holders (rejects DRM)
  tmdb.ts                       metadata only: popular titles, trailers, where to watch
src/server/auth.ts, library.ts, recommend.ts, availability.ts
src/app/api/                  REST API (auth, profiles, library, catalog, search,
                              titles, availability, subtitles, providers, trending, admin)
src/lib/attach-stream.ts      one Engine over MP4 / hls.js / dash.js
src/lib/store.ts              client state, backed by the API
src/components/               UI (browse, modal, player, profiles, auth)
scripts/                      catalog:sync, check:sources
```

The database is created on first run in `data/` (git-ignored) and the manifests
are imported automatically. Credentials never reach the browser.

### Adding a title

Add an entry to `content/catalog.json` (or a new `*.json` file in `content/`).
Each source names a provider:

```json
{ "provider": "internet-archive", "identifier": "<item>", "file": "<file.mp4>", "durationSec": 5400 }
{ "provider": "direct", "kind": "hls", "url": "https://…/master.m3u8", "host": "…", "durationSec": 600 }
```

Only add titles you have the right to stream, with a `licence` that says why.
The manifest is validated on load (unknown providers, missing licences and bad
URLs are refused). Then run `npm run check:sources`. A new provider is one adapter
in `src/server/providers/` registered in `index.ts`.

### Environment variables

See `.env.example`. All are optional: `TMDB_API_KEY` or `TMDB_ACCESS_TOKEN`,
`TMDB_REGION` (default AU), `ADMIN_TOKEN`, `DATABASE_PATH`, `CONTENT_DIR`.

## Rights notes

- Public-domain status is checked for the **United States**. Some titles may still
  be in copyright elsewhere. Check your local law before running this publicly.
- Ratings are Reelhouse advisories, not official classifications.
- DRM-protected streams are not supported and are refused by the `direct` provider.
- Video is streamed straight from the Internet Archive and the rights holders'
  test servers (Akamai, Mux). For a public service, host copies yourself.
- Some subtitles are auto-generated and labelled as such.
