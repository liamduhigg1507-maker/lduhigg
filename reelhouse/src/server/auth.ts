import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import type { Account } from "@/lib/types";
import { db } from "./db";

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_COOKIE = "rh_session";
const SESSION_DAYS = 30;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, saltB64, keyB64] = stored.split("$");
  if (scheme !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const actual = await scryptAsync(password, Buffer.from(saltB64, "base64"), expected.length);
  return timingSafeEqual(expected, actual);
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function validateCredentials(email: unknown, password: unknown): { email: string; password: string } | string {
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.length > 200) return "Enter a valid email address.";
  if (typeof password !== "string" || password.length < 8) return "Your password must be at least 8 characters.";
  if (password.length > 200) return "That password is too long.";
  return { email: email.trim().toLowerCase(), password };
}

export function findUserByEmail(email: string): { id: string; email: string; password_hash: string } | undefined {
  return db().prepare("SELECT id, email, password_hash FROM users WHERE email = ?").get(email) as
    | { id: string; email: string; password_hash: string }
    | undefined;
}

export async function createUser(email: string, password: string): Promise<Account> {
  const id = randomUUID();
  db().prepare("INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)").run(id, email, await hashPassword(password), Date.now());
  return { id, email };
}

/** Start a session and set the cookie. */
export async function startSession(userId: string, secure: boolean): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = Date.now() + SESSION_DAYS * 86400_000;
  db().prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db().prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(hashToken(token), userId, expires);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    expires: new Date(expires),
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) db().prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
  jar.delete(SESSION_COOKIE);
}

/** The signed-in account, or null. */
export async function currentUser(): Promise<Account | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = db()
    .prepare("SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?")
    .get(hashToken(token), Date.now()) as Account | undefined;
  return row ?? null;
}

/* Simple in-memory brute-force guard: 10 failed logins per email per 15 minutes. */
const failures = new Map<string, { n: number; until: number }>();

export function loginBlocked(email: string): boolean {
  const f = failures.get(email);
  return !!f && f.n >= 10 && f.until > Date.now();
}

export function recordLoginFailure(email: string): void {
  const f = failures.get(email);
  const until = Date.now() + 15 * 60_000;
  failures.set(email, f && f.until > Date.now() ? { n: f.n + 1, until } : { n: 1, until });
}

export function clearLoginFailures(email: string): void {
  failures.delete(email);
}
