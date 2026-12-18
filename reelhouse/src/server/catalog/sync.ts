import { db, getMeta, setMeta } from "../db";
import { archiveViews } from "../providers/internet-archive";
import { loadManifests, type ManifestTitle } from "./manifest";

/**
 * Import content manifests into the database. Safe to call often: it only
 * writes when the manifests have changed (or when forced).
 */
export function syncCatalog({ force = false } = {}): { changed: boolean; count: number } {
  const { titles, featured, hash } = loadManifests();
  const conn = db();
  const current = getMeta("manifest_hash");
  const count = (conn.prepare("SELECT COUNT(*) AS n FROM titles").get() as { n: number }).n;
  if (!force && current === hash && count > 0) return { changed: false, count };

  const now = Date.now();
  const upsert = conn.prepare(`
    INSERT INTO titles (id, type, name, year, popularity, added_at, data, updated_at)
    VALUES (@id, @type, @name, @year, @popularity, @addedAt, @data, @now)
    ON CONFLICT(id) DO UPDATE SET type = excluded.type, name = excluded.name, year = excluded.year,
      popularity = MAX(titles.popularity, excluded.popularity), added_at = excluded.added_at,
      data = excluded.data, updated_at = excluded.updated_at`);
  const fts = conn.prepare("INSERT INTO titles_fts (id, name, people, genres, synopsis) VALUES (?, ?, ?, ?, ?)");

  // IMMEDIATE takes the write lock first, so parallel build workers import once.
  conn.transaction(() => {
    if (!force && getMeta("manifest_hash") === hash) return;
    const ids = titles.map((t) => t.id);
    conn.prepare(`DELETE FROM titles WHERE id NOT IN (${ids.map(() => "?").join(",")})`).run(...ids);
    conn.prepare("DELETE FROM titles_fts").run();
    for (const t of titles) {
      upsert.run({ id: t.id, type: t.type, name: t.name, year: t.year, popularity: t.popularity?.value ?? 0, addedAt: t.addedAt, data: JSON.stringify(t), now });
      fts.run(t.id, t.name, [...t.cast, ...(t.directors ?? []), ...(t.creators ?? [])].join(" "), [...t.genres, ...t.moods].join(" "), t.synopsis);
    }
    setMeta("manifest_hash", hash);
    setMeta("featured", JSON.stringify(featured));
  }).immediate();
  return { changed: true, count: titles.length };
}

/** Refresh popularity from the Internet Archive's view counts (network). */
export async function refreshPopularity(): Promise<number> {
  const rows = db().prepare("SELECT id, data FROM titles").all() as { id: string; data: string }[];
  const idsByTitle = new Map<string, string[]>();
  for (const r of rows) {
    const t = JSON.parse(r.data) as ManifestTitle;
    const refs = [...(t.sources ?? []), ...(t.episodes?.[0]?.sources ?? [])];
    const ids = refs.filter((s) => s.provider === "internet-archive").map((s) => String(s.identifier));
    if (ids.length) idsByTitle.set(r.id, ids);
  }
  const views = await archiveViews([...new Set([...idsByTitle.values()].flat())]);
  const update = db().prepare("UPDATE titles SET popularity = ? WHERE id = ?");
  let n = 0;
  for (const [id, ids] of idsByTitle) {
    const v = Math.max(0, ...ids.map((x) => views[x] ?? 0));
    if (v > 0) {
      update.run(v, id);
      n++;
    }
  }
  setMeta("popularity_as_of", new Date().toISOString().slice(0, 10));
  return n;
}
