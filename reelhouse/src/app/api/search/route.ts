import { searchTitleIds } from "@/server/catalog";
import { error, json } from "@/server/http";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  if (q.length > 100) return error(400, "Query too long.");
  return json({ query: q, ids: searchTitleIds(q) });
}
