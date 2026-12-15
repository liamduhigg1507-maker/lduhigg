import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const PUBLIC = ["/login", "/api/auth"];
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname.startsWith(p))) return NextResponse.next();
  const token = req.cookies.get("fl_session")?.value;
  let ok = false;
  if (token) { try { await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET ?? "")); ok = true; } catch {} }
  if (ok) return NextResponse.next();
  if (pathname.startsWith("/api")) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const url = req.nextUrl.clone(); url.pathname = "/login"; url.search = `?next=${encodeURIComponent(pathname + req.nextUrl.search)}`;
  return NextResponse.redirect(url);
}
export const config = { matcher: ["/((?!_next|favicon|.*\\.(?:svg|png|ico)$).*)"] };
