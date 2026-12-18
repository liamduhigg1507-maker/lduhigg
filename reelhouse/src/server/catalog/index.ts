import { cacheLife, cacheTag } from "next/cache";
import type { Catalog, PlaybackSource, Title } from "@/lib/types";
import { db, getMeta } from "../db";
import { getPlaybackProvider } from "../providers";
import { sourceId, type SourceRef } from "../providers/types";
import type { ManifestTitle } from "./manifest";
import { syncCatalog } from "./sync";

function resolveSources(titleId: string, episode: number, refs: SourceRef[]): PlaybackSource[] {
  const out: PlaybackSource[] = [];
  refs.forEach((ref, index) => {
    const provider = getPlaybackProvider(ref.provider);
    if (!provider) return;
    const id = sourceId({ titleId, episode, index });
    out.push({
      ...provider.resolve(ref, { titleId, episode, index }),
      id,
      subtitles: (ref.subtitles ?? []).map((s, i) => ({ lang: s.lang, label: s.label, src: `/api/subtitles/${encodeURIComponent(id)}/${i}` })),
    });
  });
  return out;
}

/** Turn a stored manifest entry into the Title the UI uses. */
export function toTitle(m: ManifestTitle, popularity: number): Title {
  return {
    id: m.id,
    name: m.name,
    type: m.type,
    year: m.year,
    maturity: m.rating.label,
    maturityNote: m.rating.note,
    ratingSource: m.rating.source,
    runtimeMin: m.runtimeMin,
    episodes: m.episodes?.map((e) => ({
      number: e.number,
      name: e.name,
      synopsis: e.synopsis,
      runtimeMin: e.runtimeMin,
      sources: resolveSources(m.id, e.number, e.sources),
    })),
    genres: m.genres,
    moods: m.moods,
    synopsis: m.synopsis,
    cast: m.cast,
    directors: m.directors ?? [],
    creators: m.creators ?? [],
    image: m.backdrop,
    poster: m.poster,
    posterCredit: m.posterCredit,
    previewStart: m.previewStart,
    sources: resolveSources(m.id, 0, m.sources ?? []),
    trailer: m.trailer,
    licence: m.licence,
    externalIds: m.externalIds ?? {},
    addedAt: m.addedAt,
    popularity: popularity > 0 ? { value: popularity, source: m.popularity?.source ?? "Internet Archive views", asOf: getMeta("popularity_as_of") ?? m.popularity?.asOf ?? "" } : undefined,
    availability: "playable",
    origin: "catalog",
  };
}

function readTitles(): Title[] {
  syncCatalog();
  const rows = db().prepare("SELECT data, popularity FROM titles ORDER BY added_at DESC, popularity DESC").all() as { data: string; popularity: number }[];
  return rows.map((r) => toTitle(JSON.parse(r.data) as ManifestTitle, r.popularity));
}

/**
 * The whole catalogue, read from the database and cached. Tagged "catalog",
 * so a sync can refresh it without a rebuild.
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const titles = readTitles();
  const featured = JSON.parse(getMeta("featured") ?? "[]") as string[];
  const top10 = [...titles]
    .filter((t) => t.popularity)
    .sort((a, b) => (b.popularity?.value ?? 0) - (a.popularity?.value ?? 0))
    .slice(0, 10)
    .map((t) => t.id);
  return { titles, featured, top10 };
}

export async function getCatalogTitle(id: string): Promise<Title | undefined> {
  const { titles } = await getCatalog();
  return titles.find((t) => t.id === id);
}

/** The raw manifest entry, for server code that needs provider refs (subtitles, checks). */
export function getManifestTitle(id: string): ManifestTitle | undefined {
  syncCatalog();
  const row = db().prepare("SELECT data FROM titles WHERE id = ?").get(id) as { data: string } | undefined;
  return row ? (JSON.parse(row.data) as ManifestTitle) : undefined;
}

/** Full-text search over names, people, genres, moods and synopses. */
export function searchTitleIds(query: string, limit = 40): string[] {
  syncCatalog();
  const terms = query
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);
  if (terms.length === 0) return [];
  // Prefix match on every term; names weigh most.
  const match = terms.map((t) => `"${t}"*`).join(" AND ");
  const rows = db()
    .prepare("SELECT id FROM titles_fts WHERE titles_fts MATCH ? ORDER BY bm25(titles_fts, 0, 10, 4, 3, 1) LIMIT ?")
    .all(match, limit) as { id: string }[];
  return rows.map((r) => r.id);
}
