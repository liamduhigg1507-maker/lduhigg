import { getCatalog } from "@/server/catalog";

/** The playable catalogue as JSON (cached; refreshed by a sync). */
export async function GET() {
  return Response.json(await getCatalog());
}
