import { NextResponse } from "next/server";
import { getUser, route, HttpError } from "@/lib/auth";
export const GET = route(async () => {
  const u = await getUser();
  if (!u) throw new HttpError(401, "Not signed in");
  return NextResponse.json({ id: u.id, name: u.name, email: u.email, org: { id: u.org.id, name: u.org.name, credits: u.org.credits } });
});
