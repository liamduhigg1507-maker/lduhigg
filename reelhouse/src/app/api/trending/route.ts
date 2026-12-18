import { json } from "@/server/http";
import { trendingTitleIds } from "@/server/library";

/** Most-watched titles on Reelhouse this week, by number of profiles. */
export async function GET() {
  return json({ items: trendingTitleIds() });
}
