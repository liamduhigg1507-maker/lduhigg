import { error, json, requireProfile, sameOrigin } from "@/server/http";
import { saveProgress } from "@/server/library";

/** Accepts JSON, including sendBeacon's text/plain body when a tab closes. */
export async function POST(request: Request, { params }: RouteContext<"/api/profiles/[id]/progress">) {
  if (!sameOrigin(request)) return error(403, "Bad origin.");
  const r = await requireProfile((await params).id);
  if (!r.ok) return r.response;
  let body: { titleId?: unknown; t?: unknown; d?: unknown; episode?: unknown } | null = null;
  try {
    body = JSON.parse(await request.text());
  } catch {}
  const t = Number(body?.t);
  const d = Number(body?.d);
  const episode = body?.episode == null ? undefined : Number(body.episode);
  if (typeof body?.titleId !== "string" || !Number.isFinite(t) || !Number.isFinite(d) || t < 0 || d < 0 || (episode !== undefined && !Number.isInteger(episode))) {
    return error(400, "titleId, t and d required");
  }
  saveProgress(r.value.profile.id, body.titleId, { t, d, episode });
  return json({ ok: true });
}
