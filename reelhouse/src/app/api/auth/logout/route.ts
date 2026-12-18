import { endSession } from "@/server/auth";
import { error, json, sameOrigin } from "@/server/http";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return error(403, "Bad origin.");
  await endSession();
  return json({ ok: true });
}
