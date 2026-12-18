import { getCatalog } from "@/server/catalog";
import { json, requireProfile } from "@/server/http";
import { getLibrary } from "@/server/library";
import { recommend } from "@/server/recommend";

export async function GET(_request: Request, { params }: RouteContext<"/api/profiles/[id]/recommendations">) {
  const r = await requireProfile((await params).id);
  if (!r.ok) return r.response;
  const { titles } = await getCatalog();
  return json(recommend(titles, getLibrary(r.value.profile.id), { kids: r.value.profile.kids }));
}
