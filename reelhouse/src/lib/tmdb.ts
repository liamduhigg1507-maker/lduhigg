import { cacheLife } from "next/cache";
import { catalog } from "./catalog";
import type { Title } from "./types";

/**
 * Optional TMDB integration. Set TMDB_API_KEY (v3 key) or TMDB_ACCESS_TOKEN
 * (v4 read token) in .env.local to add a "Popular on TMDB" row with real
 * posters and descriptions. Without a key the app runs on mock data only.
 *
 * TMDB gives metadata and artwork only, never video, so every TMDB title plays
 * one of the open-source sample streams.
 */

const API = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p";

const GENRES: Record<number, string> = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
  99: "Documentaries", 18: "Drama", 10751: "Kids & Family", 14: "Fantasy",
  36: "History", 27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance",
  878: "Sci-Fi", 53: "Thriller", 10752: "War", 37: "Western", 10759: "Action",
  10762: "Kids & Family", 10765: "Sci-Fi", 10768: "War", 10764: "Reality", 10767: "Talk",
};

const SAMPLE_STREAMS = ["tos-hls", "bbb-hls"];

const PALETTES: [string, string, string][] = [
  ["#0f172a", "#0ea5e9", "#e0f2fe"],
  ["#1c1917", "#f97316", "#fef3c7"],
  ["#14141f", "#a855f7", "#f5d0fe"],
];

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
  vote_average?: number;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  runtime?: number;
  adult?: boolean;
}

export function tmdbEnabled(): boolean {
  return Boolean(process.env.TMDB_API_KEY || process.env.TMDB_ACCESS_TOKEN);
}

async function tmdbFetch<T>(path: string): Promise<T | null> {
  const key = process.env.TMDB_API_KEY;
  const token = process.env.TMDB_ACCESS_TOKEN;
  if (!key && !token) return null;
  const url = new URL(API + path);
  url.searchParams.set("language", "en-AU");
  if (key && !token) url.searchParams.set("api_key", key);
  try {
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}`, accept: "application/json" } : { accept: "application/json" },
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

/** Exported for tests: turn one TMDB result into a Title. */
export function mapTmdbItem(item: TmdbItem, mediaType: "movie" | "tv", index = 0): Title | null {
  const name = item.title ?? item.name;
  if (!name || !item.backdrop_path) return null;
  const date = item.release_date ?? item.first_air_date ?? "";
  const genreNames = item.genres?.map((g) => GENRES[g.id] ?? g.name) ?? (item.genre_ids ?? []).map((id) => GENRES[id]).filter(Boolean);
  const genres = [...new Set(genreNames)].slice(0, 3);
  const streamId = SAMPLE_STREAMS[item.id % SAMPLE_STREAMS.length];
  const stream = catalog.streams[streamId];
  return {
    id: `tmdb-${mediaType}-${item.id}`,
    name,
    type: mediaType === "tv" ? "series" : "film",
    year: Number(date.slice(0, 4)) || new Date().getFullYear(),
    maturity: "NR",
    maturityNote: "Not rated in this demo",
    match: Math.min(99, Math.max(60, Math.round((item.vote_average ?? 7) * 10))),
    runtimeMin: mediaType === "movie" ? item.runtime : undefined,
    genres: genres.length ? genres : ["Popular"],
    moods: [],
    synopsis: item.overview || "No description available.",
    cast: [],
    creators: [],
    image: `${IMG}/w1280${item.backdrop_path}`,
    poster: item.poster_path ? `${IMG}/w500${item.poster_path}` : undefined,
    palette: PALETTES[index % PALETTES.length],
    streamId,
    previewStart: Math.round(stream.durationSec * 0.3),
    original: false,
    isNew: false,
    isOpenFilm: false,
    source: "tmdb",
  };
}

/** This week's trending films and series, cached for a few hours. */
export async function getTmdbTrending(): Promise<Title[]> {
  "use cache";
  cacheLife("hours");
  const data = await tmdbFetch<{ results: TmdbItem[] }>("/trending/all/week");
  if (!data) return [];
  return data.results
    .filter((r) => (r.media_type === "movie" || r.media_type === "tv") && !r.adult)
    .map((r, i) => mapTmdbItem(r, r.media_type as "movie" | "tv", i))
    .filter((t): t is Title => t !== null)
    .slice(0, 18);
}

/** One TMDB title by app id ("tmdb-movie-123"), for the watch page. */
export async function getTmdbTitle(id: string): Promise<Title | null> {
  "use cache";
  cacheLife("days");
  const m = /^tmdb-(movie|tv)-(\d+)$/.exec(id);
  if (!m) return null;
  const mediaType = m[1] as "movie" | "tv";
  const item = await tmdbFetch<TmdbItem>(`/${mediaType}/${m[2]}`);
  return item ? mapTmdbItem(item, mediaType) : null;
}
