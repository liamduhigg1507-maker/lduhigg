import type { Catalog, RowDef, Title } from "./types";

/**
 * Pure helpers over a Catalog. The catalogue itself comes from the database
 * (src/server/catalog), so these run the same on the server and in the browser.
 */

export type Category = "home" | "series" | "films" | "new";

export const CATEGORY_LABELS: Record<Category, string> = {
  home: "Home",
  series: "Series",
  films: "Films",
  new: "New & Popular",
};

const GENRE_ROWS: { label: string; genres: string[] }[] = [
  { label: "Classic Horror", genres: ["Horror"] },
  { label: "Screwball & Slapstick", genres: ["Comedy"] },
  { label: "Thrillers & Mysteries", genres: ["Thriller", "Mystery", "Crime"] },
  { label: "Animation", genres: ["Animation"] },
  { label: "Sci-Fi & Fantasy", genres: ["Sci-Fi", "Fantasy"] },
  { label: "The Silent Era", genres: ["Silent Films"] },
  { label: "Documentaries", genres: ["Documentaries"] },
  { label: "TV Series", genres: ["TV Series"] },
  { label: "Short Films", genres: ["Short Films"] },
];

export function getTitle(catalog: Catalog, id: string): Title | undefined {
  return catalog.titles.find((t) => t.id === id);
}

function inCategory(t: Title, category: Category): boolean {
  if (category === "series") return t.type === "series";
  if (category === "films") return t.type === "film";
  return true;
}

const byPopularity = (a: Title, b: Title) => (b.popularity?.value ?? 0) - (a.popularity?.value ?? 0);
const byAdded = (a: Title, b: Title) => b.addedAt.localeCompare(a.addedAt) || byPopularity(a, b);

/** The rows of a browse page. Personal rows (Continue Watching, My List, picks) are added on the client. */
export function getRows(catalog: Catalog, category: Category): RowDef[] {
  const pool = catalog.titles.filter((t) => inCategory(t, category));
  const poolIds = new Set(pool.map((t) => t.id));
  const top10 = catalog.top10.filter((id) => poolIds.has(id));
  const rows: RowDef[] = [];
  const popular = [...pool].sort(byPopularity).map((t) => t.id);
  const recent = [...pool].sort(byAdded).slice(0, 14).map((t) => t.id);

  if (category === "new") {
    rows.push({ id: "recent", label: "Recently Added", titleIds: recent });
    rows.push({ id: "top10", label: "Top 10 Most Viewed", titleIds: top10, variant: "top10" });
    rows.push({ id: "popular", label: "Most Popular", titleIds: popular });
    return rows.filter((r) => r.titleIds.length > 0);
  }

  rows.push({ id: "popular", label: category === "series" ? "Popular Series" : "Popular on Reelhouse", titleIds: popular.slice(0, 14) });
  if (top10.length >= 5) {
    const label = category === "series" ? "Top 10 Series" : category === "films" ? "Top 10 Films" : "Top 10 Most Viewed";
    rows.push({ id: "top10", label, titleIds: top10, variant: "top10" });
  }
  rows.push({ id: "recent", label: "Recently Added", titleIds: recent });
  for (const g of GENRE_ROWS) {
    if (category === "series" && g.label === "TV Series") continue;
    const ids = pool.filter((t) => t.genres.some((x) => g.genres.includes(x))).sort(byPopularity).map((t) => t.id);
    if (ids.length >= 2) rows.push({ id: `genre-${g.label}`, label: g.label, titleIds: ids });
  }
  return rows.filter((r) => r.titleIds.length > 0);
}

/** Featured title for a page's hero banner: the first featured title in the category. */
export function getFeatured(catalog: Catalog, category: Category): Title {
  const pool = catalog.titles.filter((t) => inCategory(t, category));
  for (const id of catalog.featured) {
    const t = pool.find((x) => x.id === id);
    if (t) return t;
  }
  return [...pool].filter((t) => t.image).sort(byPopularity)[0] ?? pool[0] ?? catalog.titles[0];
}

/** Titles that share the most genres, moods and people with `title`. */
export function similarTitles(title: Title, pool: Title[], count = 9): Title[] {
  const people = new Set([...title.directors, ...title.cast.slice(0, 4)]);
  return pool
    .filter((t) => t.id !== title.id)
    .map((t) => ({
      t,
      score:
        t.genres.filter((g) => g !== "Classics" && title.genres.includes(g)).length * 2 +
        t.moods.filter((m) => title.moods.includes(m)).length +
        [...t.directors, ...t.cast.slice(0, 4)].filter((p) => people.has(p)).length * 3,
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || byPopularity(a.t, b.t))
    .slice(0, count)
    .map((x) => x.t);
}

export function top10Rank(catalog: Catalog, id: string): number | undefined {
  const i = catalog.top10.indexOf(id);
  return i === -1 ? undefined : i + 1;
}

/** Playback sources for a film, or for an episode of a series. */
export function sourcesFor(title: Title, episode?: number) {
  if (title.type === "series") {
    const ep = title.episodes?.find((e) => e.number === (episode ?? 1)) ?? title.episodes?.[0];
    return ep?.sources ?? [];
  }
  return title.sources;
}

/** The source used for muted previews: the first one of the film or first episode. */
export function previewSource(title: Title) {
  return sourcesFor(title)[0];
}
