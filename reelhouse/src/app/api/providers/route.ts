import { json } from "@/server/http";
import { listProviders } from "@/server/providers";

export async function GET() {
  return json({ providers: listProviders() });
}
