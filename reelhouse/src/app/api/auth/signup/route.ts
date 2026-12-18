import { createUser, findUserByEmail, startSession, validateCredentials } from "@/server/auth";
import { error, isSecure, json, readJson, sameOrigin } from "@/server/http";
import { createDefaultProfiles, listProfiles } from "@/server/library";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return error(403, "Bad origin.");
  const body = await readJson<{ email?: unknown; password?: unknown }>(request);
  const creds = validateCredentials(body?.email, body?.password);
  if (typeof creds === "string") return error(400, creds);
  if (findUserByEmail(creds.email)) return error(409, "There's already an account with that email. Sign in instead.");
  const account = await createUser(creds.email, creds.password);
  createDefaultProfiles(account.id, account.email);
  await startSession(account.id, isSecure(request));
  return json({ account, profiles: listProfiles(account.id) }, { status: 201 });
}
