import { clearLoginFailures, findUserByEmail, loginBlocked, recordLoginFailure, startSession, validateCredentials, verifyPassword } from "@/server/auth";
import { error, isSecure, json, readJson, sameOrigin } from "@/server/http";
import { listProfiles } from "@/server/library";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return error(403, "Bad origin.");
  const body = await readJson<{ email?: unknown; password?: unknown }>(request);
  const creds = validateCredentials(body?.email, body?.password);
  if (typeof creds === "string") return error(400, "Incorrect email or password.");
  if (loginBlocked(creds.email)) return error(429, "Too many attempts. Try again in 15 minutes.");
  const user = findUserByEmail(creds.email);
  if (!user || !(await verifyPassword(creds.password, user.password_hash))) {
    recordLoginFailure(creds.email);
    return error(401, "Incorrect email or password.");
  }
  clearLoginFailures(creds.email);
  await startSession(user.id, isSecure(request));
  return json({ account: { id: user.id, email: user.email }, profiles: listProfiles(user.id) });
}
