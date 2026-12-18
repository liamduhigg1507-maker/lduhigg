import raw from "@/data/catalog.json";
import type { Catalog, Maturity, RowDef, Stream, Title } from "./types";

const MATURITIES: readonly Maturity[] = ["G", "PG", "M", "MA15+", "NR"];

function fail(msg: string): never {
  throw new Error(`catalog.json: ${msg}`);
}

/**
 * The mock catalogue is plain JSON, so check it once at load time and hand the
 * rest of the app properly typed data.
 */
function parseCatalog(data: typeof raw): Catalog {
  const streams: Record<string, Stream> = {};
  for (const [id, s] of Object.entries(data.streams)) {
    if (s.kind !== "hls" && s.kind !== "mp4") fail(`stream ${id} has bad kind ${s.kind}`);
    streams[id] = { id, ...s, kind: s.kind };
  }

  const titles: Title[] = data.titles.map((t) => {
    if (t.type !== "film" && t.type !== "series") fail(`${t.id} has bad type`);
    if (!MATURITIES.includes(t.maturity as Maturity)) fail(`${t.id} has bad maturity`);
    if (!streams[t.streamId]) fail(`${t.id} uses unknown stream ${t.streamId}`);
    if (t.palette.length !== 3) fail(`${t.id} needs three palette colours`);
    return {
      ...t,
      type: t.type,
      maturity: t.maturity as Maturity,
      palette: [t.palette[0], t.palette[1], t.palette[2]],
      source: "catalog",
    };
  });

  const ids = new Set(titles.map((t) => t.id));
  for (const id of [data.featuredId, ...data.trending, ...data.top10]) {
    if (!ids.has(id)) fail(`row refers to unknown title ${id}`);
  }

  return { featuredId: data.featuredId, streams, titles, trending: data.trending, top10: data.top10 };
}

export const catalog: Catalog = parseCatalog(raw);

const byId = new Map(catalog.titles.map((t) => [t.id, t]));

export function getTitle(id: string): Title | undefined {
  return byId.get(id);
}

export function getStream(id: string): Stream {
  return catalog.streams[id] ?? catalog.streams["bbb-hls"];
}

export function allStreams(): Stream[] {
  return Object.values(catalog.streams);
}

export type Category = "home" | "series" | "films" | "new";

export const CATEGORY_LABELS: Record<Category, string> = {
  home: "Home",
  series: "Series",
  films: "Films",
  new: "New & Popular",
};

const GENRE_ROWS: { label: string; genres: string[] }[] = [
  { label: "Sci-Fi & Fantasy", genres: ["Sci-Fi", "Fantasy"] },
  { label: "Animation", genres: ["Animation"] },
  { label: "Thrillers & Horror", genres: ["Thriller", "Horror", "Mystery"] },
  { label: "Feel-Good Comedies", genres: ["Comedy"] },
  { label: "Award-Winning Dramas", genres: ["Drama", "Romance", "Sport"] },
  { label: "Documentaries & Nature", genres: ["Documentaries", "Nature"] },
  { label: "Short Films", genres: ["Short Films"] },
];

function inCategory(t: Title, category: Category): boolean {
  if (category === "series") return t.type === "series";
  if (category === "films") return t.type === "film";
  return true;
}

/** The rows of a browse page, as lists of title ids. Personal rows are added on the client. */
export function getRows(category: Category): RowDef[] {
  const pool = catalog.titles.filter((t) => inCategory(t, category));
  const poolIds = new Set(pool.map((t) => t.id));
  const keep = (ids: string[]) => ids.filter((id) => poolIds.has(id));

  const rows: RowDef[] = [];

  if (category === "new") {
    const newest = [...pool].sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.year - a.year);
    rows.push({ id: "new", label: "New on Reelhouse", titleIds: newest.filter((t) => t.isNew).map((t) => t.id) });
    rows.push({ id: "top10", label: "Top 10 in Australia Today", titleIds: keep(catalog.top10), variant: "top10" });
    rows.push({ id: "trending", label: "Trending Now", titleIds: keep(catalog.trending) });
    rows.push({ id: "coming", label: "Worth the Wait", titleIds: newest.filter((t) => !t.isNew).map((t) => t.id) });
    return rows;
  }

  rows.push({ id: "trending", label: "Trending Now", titleIds: keep(catalog.trending) });
  const top10Label = category === "series" ? "Top 10 Series in Australia Today" : category === "films" ? "Top 10 Films in Australia Today" : "Top 10 in Australia Today";
  rows.push({ id: "top10", label: top10Label, titleIds: keep(catalog.top10), variant: "top10" });
  rows.push({ id: "originals", label: "Only on Reelhouse", titleIds: pool.filter((t) => t.original).map((t) => t.id) });

  for (const g of GENRE_ROWS) {
    const ids = pool.filter((t) => t.genres.some((x) => g.genres.includes(x))).map((t) => t.id);
    if (ids.length >= 2) rows.push({ id: `genre-${g.label}`, label: g.label, titleIds: ids });
  }
  return rows.filter((r) => r.titleIds.length > 0);
}

/** Featured title for a page's hero banner. */
export function getFeatured(category: Category): Title {
  const pool = catalog.titles.filter((t) => inCategory(t, category));
  const featured = getTitle(catalog.featuredId);
  if (featured && pool.includes(featured)) return featured;
  return pool.find((t) => t.image) ?? pool[0] ?? catalog.titles[0];
}

/** Titles that share the most genres and moods with `title`. */
export function similarTitles(title: Title, pool: Title[] = catalog.titles, count = 9): Title[] {
  return pool
    .filter((t) => t.id !== title.id)
    .map((t) => ({
      t,
      score:
        t.genres.filter((g) => title.genres.includes(g)).length * 2 +
        t.moods.filter((m) => title.moods.includes(m)).length,
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.t.match - a.t.match)
    .slice(0, count)
    .map((x) => x.t);
}

export function top10Rank(id: string): number | undefined {
  const i = catalog.top10.indexOf(id);
  return i === -1 ? undefined : i + 1;
}
