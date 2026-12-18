import { error, json, readJson, requireProfile, sameOrigin } from "@/server/http";
import { toggleWatchlist } from "@/server/library";

export async function POST(request: Request, { params }: RouteContext<"/api/profiles/[id]/watchlist">) {
  if (!sameOrigin(request)) return error(403, "Bad origin.");
  const r = await requireProfile((await params).id);
  if (!r.ok) return r.response;
  const body = await readJson<{ titleId?: unknown }>(request);
  if (typeof body?.titleId !== "string" || body.titleId.length > 100) return error(400, "titleId required");
  return json({ inList: toggleWatchlist(r.value.profile.id, body.titleId) });
}
