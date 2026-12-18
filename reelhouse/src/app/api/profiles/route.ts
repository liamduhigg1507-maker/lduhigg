import { error, json, readJson, requireUser, sameOrigin } from "@/server/http";
import { listProfiles, saveProfiles } from "@/server/library";

export async function GET() {
  const u = await requireUser();
  if (!u.ok) return u.response;
  return json({ profiles: listProfiles(u.value.id) });
}

/** Replace the account's profile list (add, edit, reorder, delete). */
export async function PUT(request: Request) {
  if (!sameOrigin(request)) return error(403, "Bad origin.");
  const u = await requireUser();
  if (!u.ok) return u.response;
  const body = await readJson<{ profiles?: unknown[] }>(request);
  const result = saveProfiles(u.value.id, body?.profiles ?? []);
  if (typeof result === "string") return error(400, result);
  return json({ profiles: result });
}
