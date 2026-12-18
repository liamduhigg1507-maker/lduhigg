# Reelhouse

A responsive, Netflix-style streaming web app built with Next.js (App Router),
Tailwind CSS and TypeScript. It plays openly licensed sample films. It uses no
proprietary assets, DRM streams or streaming-service trademarks.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Production build:

```bash
npm run build && npm start
```

Checks: `npx tsc --noEmit` (zero errors) and `npm run lint` (clean).

## What's in it

| Route | What it does |
| --- | --- |
| `/` | "Who's watching?" profile picker. Add, edit and delete profiles; Kids profiles only see G and PG titles. |
| `/browse` | Home: hero banner with a muted auto-preview, Play and More Info, then carousels: Continue Watching, Trending, Top 10, My List, Only on Reelhouse and genre rows. |
| `/browse/series`, `/films`, `/new` | Same layout, filtered. |
| `/browse/my-list` | Grid of titles you've added. |
| `/watch/[id]` | Full-screen HTML5 player for MP4 and HLS. Add `?e=2` for an episode. |

- **Navbar:** transparent over the hero, solid `#141414` once you scroll. Has search (titles, cast, genres, moods), a notifications menu and a profile switcher.
- **Hover cards:** on mouse devices, hovering a card for about half a second opens a bigger preview card. It shows a muted clip, Play, Add to My List, Like, More Info, match score, maturity badge, length and moods. On touch screens, tapping opens the details modal.
- **Details modal:** preview header, metadata, cast and genres, an episode list for series, More Like This, and the licence for the video.
- **Player:** hls.js for HLS (native HLS only where Media Source isn't available, e.g. older iPhones), quality levels, subtitles, speed, ±10 s, volume, full screen, scrubbing with time preview, auto-hiding controls and resume from where you left off. Keys: Space/K play, ←/→ seek, ↑/↓ volume, F full screen, M mute, C subtitles, Esc back.
- **Saved per browser** (localStorage, per profile): profiles, My List, likes and watch progress. There is no account system.
- Muted previews are skipped for users with reduced motion or data saver turned on.

## Data

- `src/data/catalog.json`: mock metadata for 22 titles, the sample streams, and the Trending and Top 10 lists. It is checked at load time in `src/lib/catalog.ts`.
- Four titles are real open films or footage (Tears of Steel, Big Buck Bunny, Sintel, and the CC0 "Bloom" clip). The rest are made-up demo titles. They use generated artwork and play one of the sample streams.
- `public/stills/`: frames taken from those open films.

### Optional TMDB row

Copy `.env.example` to `.env.local` and set `TMDB_API_KEY` (or `TMDB_ACCESS_TOKEN`).
A "Popular on TMDB This Week" row then appears with real posters and descriptions. TMDB has no video, so those titles play a sample stream. The footer adds TMDB's required credit. Without a key the row is simply left out. This path was built but not tested against the live API.

## Video sources and licences

| Stream | Source | Licence |
| --- | --- | --- |
| Tears of Steel (HLS, with subtitles) | Blender Foundation, via Mux test streams | CC BY 3.0 |
| Big Buck Bunny (HLS) | Blender Foundation, via Mux test streams | CC BY 3.0 |
| Sintel, Big Buck Bunny (10-second MP4 clips) | Blender Foundation, via test-videos.co.uk | CC BY 3.0 |
| Flower (5-second MP4) | MDN Web Docs examples | CC0 |

Those hosts are third-party test servers. For anything public, copy the files to
your own storage or CDN and update `streams` in `catalog.json`.

## Project layout

```
src/app/            routes (profile picker, browse, category, watch, not-found)
src/components/     Artwork, Avatar, AutoPreview, badges, icons, logo, profile picker
src/components/browse/  navbar, hero, rows, hover card, modal, search, My List
src/components/player/  VideoPlayer
src/lib/            catalogue, TMDB client, HLS/MP4 attach, localStorage store, formatting
```

This app uses Next.js 16 with `cacheComponents`. Route `params` are read inside
`<Suspense>`, and the TMDB fetch uses `"use cache"`.
