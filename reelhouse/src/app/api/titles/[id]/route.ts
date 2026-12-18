import { getCatalogTitle } from "@/server/catalog";
import { error, json } from "@/server/http";
import { getTmdbTitle, getWhereToWatch, tmdbEnabled } from "@/server/providers/tmdb";

/** One title. External (TMDB) titles include where to watch them legally. */
export async function GET(_request: Request, { params }: RouteContext<"/api/titles/[id]">) {
  const { id } = await params;
  const title = (await getCatalogTitle(id)) ?? (id.startsWith("tmdb-") ? await getTmdbTitle(id) : null);
  if (!title) return error(404, "Title not found.");
  const whereToWatch = title.availability === "external" && tmdbEnabled() && title.externalIds.tmdb ? await getWhereToWatch(title.externalIds.tmdb) : null;
  return json({ title, whereToWatch });
}
