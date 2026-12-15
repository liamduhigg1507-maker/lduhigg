import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./db";

export const COOKIE = "fl_session";
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET ?? "");

export async function createSession(userId: string, orgId: string) {
  const token = await new SignJWT({ orgId }).setProtectedHeader({ alg: "HS256" }).setSubject(userId).setIssuedAt().setExpirationTime("7d").sign(key());
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 7 * 86400 });
}
export async function verifyToken(token?: string) {
  if (!token) return null;
  try { const { payload } = await jwtVerify(token, key()); return { userId: payload.sub as string, orgId: payload.orgId as string }; } catch { return null; }
}
export async function getSession() {
  return verifyToken((await cookies()).get(COOKIE)?.value);
}
export async function getUser() {
  const s = await getSession();
  if (!s) return null;
  return prisma.user.findUnique({ where: { id: s.userId }, include: { org: true } });
}
export class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }
export async function requireSession() {
  const s = await getSession();
  if (!s) throw new HttpError(401, "Not signed in");
  return s;
}
/** Wraps a route handler: JSON errors, auth check and zod validation messages. */
export function route<A extends unknown[]>(fn: (...a: A) => Promise<Response>) {
  return async (...a: A) => {
    try { return await fn(...a); } catch (e: any) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e?.name === "ZodError") return NextResponse.json({ error: "Invalid request", issues: e.issues }, { status: 400 });
      console.error(e);
      return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
  };
}
