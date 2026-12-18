import { json, requireProfile } from "@/server/http";
import { getLibrary } from "@/server/library";

export async function GET(_request: Request, { params }: RouteContext<"/api/profiles/[id]/library">) {
  const r = await requireProfile((await params).id);
  if (!r.ok) return r.response;
  return json(getLibrary(r.value.profile.id));
}
