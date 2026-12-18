import type { Rating } from "@/lib/types";
import { error, json, readJson, requireProfile, sameOrigin } from "@/server/http";
import { setRating } from "@/server/library";

const RATINGS = new Set(["up", "down", "love"]);

export async function POST(request: Request, { params }: RouteContext<"/api/profiles/[id]/ratings">) {
  if (!sameOrigin(request)) return error(403, "Bad origin.");
  const r = await requireProfile((await params).id);
  if (!r.ok) return r.response;
  const body = await readJson<{ titleId?: unknown; rating?: unknown }>(request);
  if (typeof body?.titleId !== "string" || body.titleId.length > 100) return error(400, "titleId required");
  const rating = body.rating === null ? null : RATINGS.has(String(body.rating)) ? (body.rating as Rating) : undefined;
  if (rating === undefined) return error(400, "rating must be up, down, love or null");
  setRating(r.value.profile.id, body.titleId, rating);
  return json({ ok: true });
}
