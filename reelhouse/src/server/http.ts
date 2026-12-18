import type { Account, Profile } from "@/lib/types";
import { currentUser } from "./auth";
import { ownedProfile } from "./library";

export function json(data: unknown, init: ResponseInit = {}): Response {
  return Response.json(data, { ...init, headers: { "Cache-Control": "no-store", ...(init.headers ?? {}) } });
}

export function error(status: number, message: string): Response {
  return json({ error: message }, { status });
}

export async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

/** Secure cookies only when the request came over HTTPS (so local http dev still works). */
export function isSecure(request: Request): boolean {
  return new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
}

type Ok<T> = { ok: true; value: T };
type Fail = { ok: false; response: Response };

export async function requireUser(): Promise<Ok<Account> | Fail> {
  const user = await currentUser();
  return user ? { ok: true, value: user } : { ok: false, response: error(401, "Sign in first.") };
}

export async function requireProfile(profileId: string): Promise<Ok<{ user: Account; profile: Profile }> | Fail> {
  const u = await requireUser();
  if (!u.ok) return u;
  const profile = ownedProfile(u.value.id, profileId);
  return profile ? { ok: true, value: { user: u.value, profile } } : { ok: false, response: error(404, "Profile not found.") };
}

/** Rejects cross-site form posts: state-changing requests must come from this origin. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
