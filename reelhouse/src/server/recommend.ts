import type { Recommendation, Title } from "@/lib/types";
import type { Library } from "./library";

/**
 * Content-based recommendations from a profile's own signals: what it watched
 * (and finished), liked, disliked and saved. Each signal adds weight to the
 * title's genres, moods, directors, cast and decade; candidates are scored by
 * how well they match that taste. With no signals yet, nothing is returned and
 * the UI shows no match scores.
 */

const W = { genre: 1, mood: 0.6, director: 1.6, cast: 0.8, decade: 0.4 };

function features(t: Title): [string, number][] {
  return [
    ...t.genres.filter((g) => g !== "Classics" && g !== "TV Series").map((g) => [`g:${g}`, W.genre] as [string, number]),
    ...t.moods.map((m) => [`m:${m}`, W.mood] as [string, number]),
    ...t.directors.map((d) => [`d:${d}`, W.director] as [string, number]),
    ...t.cast.slice(0, 4).map((c) => [`c:${c}`, W.cast] as [string, number]),
    [`y:${Math.floor(t.year / 10)}`, W.decade],
  ];
}

export function recommend(titles: Title[], lib: Library, opts: { kids: boolean; limit?: number }): { items: Recommendation[]; because?: { titleId: string; items: string[] } } {
  const byId = new Map(titles.map((t) => [t.id, t]));
  const signal = new Map<string, number>();
  const add = (id: string, w: number) => byId.has(id) && signal.set(id, (signal.get(id) ?? 0) + w);

  const seenFinished = new Set<string>();
  for (const h of lib.history) {
    add(h.titleId, h.finished ? 3 : 1.5);
    if (h.finished && byId.get(h.titleId)?.type === "film") seenFinished.add(h.titleId);
  }
  for (const [id, r] of Object.entries(lib.ratings)) add(id, r === "love" ? 5 : r === "up" ? 3 : -4);
  for (const id of lib.watchlist) add(id, 1.2);
  if (signal.size === 0) return { items: [] };

  const taste = new Map<string, number>();
  for (const [id, w] of signal) for (const [f, fw] of features(byId.get(id)!)) taste.set(f, (taste.get(f) ?? 0) + w * fw);

  const allowed = (t: Title) => !opts.kids || t.maturity === "G" || t.maturity === "PG";
  const disliked = new Set(Object.entries(lib.ratings).filter(([, r]) => r === "down").map(([id]) => id));

  const scored = titles
    .filter((t) => allowed(t) && !disliked.has(t.id) && !seenFinished.has(t.id))
    .map((t) => {
      const fs = features(t);
      const raw = fs.reduce((s, [f, fw]) => s + (taste.get(f) ?? 0) * fw, 0) / Math.sqrt(fs.length);
      return { t, raw };
    })
    .filter((x) => x.raw > 0);
  const max = Math.max(...scored.map((x) => x.raw), 1);

  // "Because you watched": the strongest positive seed, and the titles most like it.
  const seedId = [...signal.entries()].filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1])[0]?.[0];
  const seed = seedId ? byId.get(seedId) : undefined;
  let because: { titleId: string; items: string[] } | undefined;
  if (seed) {
    const seedF = new Map(features(seed));
    const similar = titles
      .filter((t) => t.id !== seed.id && allowed(t) && !disliked.has(t.id))
      .map((t) => ({ id: t.id, s: features(t).reduce((acc, [f, fw]) => acc + (seedF.has(f) ? fw : 0), 0) }))
      .filter((x) => x.s >= 1.5)
      .sort((a, b) => b.s - a.s)
      .slice(0, 12)
      .map((x) => x.id);
    if (similar.length >= 2) because = { titleId: seed.id, items: similar };
  }

  const items = scored
    .sort((a, b) => b.raw - a.raw)
    .slice(0, opts.limit ?? 20)
    .map(({ t, raw }) => ({ titleId: t.id, match: Math.round(62 + 37 * (raw / max)), because: seed && seed.id !== t.id ? seed.name : undefined }));
  return { items, because };
}
