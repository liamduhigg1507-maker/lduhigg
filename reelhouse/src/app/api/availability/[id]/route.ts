import { checkTitle } from "@/server/availability";
import { getCatalogTitle } from "@/server/catalog";
import { error, json } from "@/server/http";

/** Check (or return the cached check of) a title's playback sources. */
export async function GET(request: Request, { params }: RouteContext<"/api/availability/[id]">) {
  const title = await getCatalogTitle((await params).id);
  if (!title) return error(404, "Title not found.");
  const force = new URL(request.url).searchParams.get("force") === "1";
  const sources = await checkTitle(title, { force });
  return json({ titleId: title.id, ok: sources.some((s) => s.ok), sources });
}
