import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { refreshPopularity, syncCatalog } from "@/server/catalog/sync";
import { error, json } from "@/server/http";

/**
 * Re-import content manifests (and optionally refresh popularity) without a
 * rebuild. Needs ADMIN_TOKEN: `curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" .../api/admin/sync`.
 */
export async function POST(request: Request) {
  const token = process.env.ADMIN_TOKEN;
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (!token || given.length !== token.length || !timingSafeEqual(Buffer.from(given), Buffer.from(token))) return error(401, "Unauthorised.");
  try {
    const result = syncCatalog({ force: true });
    const refresh = new URL(request.url).searchParams.get("popularity") === "1" ? await refreshPopularity() : 0;
    revalidateTag("catalog", "max");
    return json({ ...result, popularityUpdated: refresh });
  } catch (err) {
    return error(400, (err as Error).message);
  }
}
