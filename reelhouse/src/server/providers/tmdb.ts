import { cacheLife, cacheTag } from "next/cache";
import type { Maturity, Title, Trailer, WhereToWatch, WatchOption } from "@/lib/types";

/**
 * TMDB metadata adapter. Gives today's popular films and series with real
 * posters, backdrops, cast, AU classifications, official YouTube trailers and
 * where each one can be watched legally in Australia (TMDB's watch-provider
 * data comes from JustWatch). TMDB has no video, so these titles are
 * "external": Reelhouse shows the trailer and where to watch, never a fake
 * Play button.
 *
 * Needs TMDB_API_KEY (v3 key) or TMDB_ACCESS_TOKEN (v4 read token), kept
 * server-side. Free at https://www.themoviedb.org/settings/api.
 */

const API = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p";
const REGION = process.env.TMDB_REGION ?? "AU";

export const tmdbInfo = {
  id: "tmdb",
  name: "TMDB",
  website: "https://www.themoviedb.org",
  role: "Metadata, trailers and where-to-watch for current films and series",
  env: ["TMDB_API_KEY or TMDB_ACCESS_TOKEN", "TMDB_REGION (optional, default AU)"],
};

const GENRES: Record<number, string> = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
  99: "Documentaries", 18: "Drama", 10751: "Kids & Family", 14: "Fantasy",
  36: "History", 27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance",
  878: "Sci-Fi", 53: "Thriller", 10752: "War", 37: "Western", 10759: "Action",
  10762: "Kids & Family", 10765: "Sci-Fi", 10768: "War", 10764: "Reality", 10767: "Talk",
};

const AU_RATINGS: Record<string, Maturity> = { G: "G", PG: "PG", M: "M", "MA 15+": "MA15+", "MA15+": "MA15+", "R 18+": "R18+", "R18+": "R18+" };

interface TmdbItem {
  id: number;
  media_type?: "movie" | "tv" | "person";
  title?: string;
  name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  backdrop_path?: string | null;
  poster_path?: string | null;
  popularity?: number;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  runtime?: number;
  episode_run_time?: number[];
  adult?: boolean;
  credits?: { cast: { name: string }[]; crew: { name: string; job: string }[] };
  created_by?: { name: string }[];
  videos?: { results: { site: string; type: string; key: string; name: string; official: boolean }[] };
  release_dates?: { results: { iso_3166_1: string; release_dates: { certification: string }[] }[] };
  content_ratings?: { results: { iso_3166_1: string; rating: string }[] };
  external_ids?: { imdb_id?: string | null; wikidata_id?: string | null };
}

export function tmdbEnabled(): boolean {
  return Boolean(process.env.TMDB_API_KEY || process.env.TMDB_ACCESS_TOKEN);
}

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  const key = process.env.TMDB_API_KEY;
  const token = process.env.TMDB_ACCESS_TOKEN;
  if (!key && !token) return null;
  const url = new URL(API + path);
  url.searchParams.set("language", "en-AU");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  if (key && !token) url.searchParams.set("api_key", key);
  try {
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}`, accept: "application/json" } : { accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.warn(`TMDB ${path} returned ${res.status}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.warn(`TMDB ${path} failed`, err);
    return null;
  }
}

function pickTrailer(item: TmdbItem): Trailer | undefined {
  const vids = (item.videos?.results ?? []).filter((v) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"));
  vids.sort((a, b) => Number(b.official) - Number(a.official) || Number(b.type === "Trailer") - Number(a.type === "Trailer"));
  const v = vids[0];
  return v ? { provider: "youtube", key: v.key, name: v.name } : undefined;
}

function rating(item: TmdbItem, mediaType: "movie" | "tv"): { maturity: Maturity; source: string } {
  const cert =
    mediaType === "movie"
      ? item.release_dates?.results.find((r) => r.iso_3166_1 === REGION)?.release_dates.map((d) => d.certification).find(Boolean)
      : item.content_ratings?.results.find((r) => r.iso_3166_1 === REGION)?.rating;
  const m = cert ? AU_RATINGS[cert.trim()] : undefined;
  return m ? { maturity: m, source: `Classification (${REGION}) via TMDB` } : { maturity: "NR", source: "Not rated" };
}

export function mapTmdbItem(item: TmdbItem, mediaType: "movie" | "tv"): Title | null {
  const name = item.title ?? item.name;
  if (!name || !item.backdrop_path || item.adult) return null;
  const date = item.release_date ?? item.first_air_date ?? "";
  const genreNames = item.genres?.map((g) => GENRES[g.id] ?? g.name) ?? (item.genre_ids ?? []).map((id) => GENRES[id]).filter(Boolean);
  const r = rating(item, mediaType);
  const directors = item.credits?.crew.filter((c) => c.job === "Director").map((c) => c.name) ?? [];
  return {
    id: `tmdb-${mediaType}-${item.id}`,
    name,
    type: mediaType === "tv" ? "series" : "film",
    year: Number(date.slice(0, 4)) || new Date().getFullYear(),
    maturity: r.maturity,
    maturityNote: r.maturity === "NR" ? "No Australian rating listed" : "",
    ratingSource: r.source,
    runtimeMin: mediaType === "movie" ? item.runtime || undefined : item.episode_run_time?.[0],
    genres: [...new Set(genreNames)].slice(0, 3),
    moods: [],
    synopsis: item.overview || "No description available.",
    cast: item.credits?.cast.slice(0, 6).map((c) => c.name) ?? [],
    directors,
    creators: item.created_by?.map((c) => c.name) ?? [],
    image: `${IMG}/w1280${item.backdrop_path}`,
    poster: item.poster_path ? `${IMG}/w500${item.poster_path}` : undefined,
    previewStart: 0,
    sources: [],
    trailer: pickTrailer(item),
    externalIds: {
      tmdb: `${mediaType}/${item.id}`,
      imdb: item.external_ids?.imdb_id ?? undefined,
      wikidata: item.external_ids?.wikidata_id ?? undefined,
    },
    addedAt: date,
    popularity: item.popularity ? { value: item.popularity, source: "TMDB popularity", asOf: new Date().toISOString().slice(0, 10) } : undefined,
    availability: "external",
    origin: "tmdb",
  };
}

/** Today's most popular films and series, with trailers. Cached for a few hours. */
export async function getTmdbPopular(): Promise<Title[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("tmdb");
  const data = await tmdbFetch<{ results: TmdbItem[] }>("/trending/all/day", { region: REGION });
  if (!data) return [];
  const items = data.results.filter((r) => r.media_type === "movie" || r.media_type === "tv").slice(0, 16);
  // Details add trailers, cast and ratings. Small batch, cached with the list.
  const detailed = await Promise.all(items.map((r) => getTmdbDetails(r.media_type as "movie" | "tv", r.id)));
  return detailed.filter((t): t is Title => t !== null);
}

async function getTmdbDetails(mediaType: "movie" | "tv", id: number): Promise<Title | null> {
  const append = mediaType === "movie" ? "credits,videos,release_dates,external_ids" : "credits,videos,content_ratings,external_ids";
  const item = await tmdbFetch<TmdbItem>(`/${mediaType}/${id}`, { append_to_response: append, include_video_language: "en,null" });
  return item ? mapTmdbItem(item, mediaType) : null;
}

/** One TMDB title by app id ("tmdb-movie-123"). */
export async function getTmdbTitle(appId: string): Promise<Title | null> {
  "use cache";
  cacheLife("days");
  cacheTag("tmdb");
  const m = /^tmdb-(movie|tv)-(\d+)$/.exec(appId);
  if (!m) return null;
  return getTmdbDetails(m[1] as "movie" | "tv", Number(m[2]));
}

interface ProviderEntry {
  provider_name: string;
  logo_path?: string;
}

/** Where a title can be watched legally in the region, from TMDB/JustWatch. */
export async function getWhereToWatch(tmdbRef: string): Promise<WhereToWatch | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("tmdb");
  if (!/^(movie|tv)\/\d+$/.test(tmdbRef)) return null;
  const data = await tmdbFetch<{ results: Record<string, { link: string } & Partial<Record<"flatrate" | "free" | "ads" | "rent" | "buy", ProviderEntry[]>>> }>(
    `/${tmdbRef}/watch/providers`,
  );
  const region = data?.results[REGION];
  if (!region) return null;
  const options: WatchOption[] = [];
  const seen = new Set<string>();
  for (const [key, type] of [["flatrate", "stream"], ["free", "free"], ["ads", "ads"], ["rent", "rent"], ["buy", "buy"]] as const) {
    for (const p of region[key] ?? []) {
      const k = `${p.provider_name}:${type}`;
      if (seen.has(k)) continue;
      seen.add(k);
      options.push({ provider: p.provider_name, type, logo: p.logo_path ? `${IMG}/w92${p.logo_path}` : undefined });
    }
  }
  return { region: REGION, link: region.link, options };
}
