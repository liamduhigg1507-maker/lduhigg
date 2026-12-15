import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireSession, route } from "@/lib/auth";
import { querySchema } from "@/lib/search";

// Saved searches belong to the signed-in user.
export const GET = route(async () => {
  const { userId } = await requireSession();
  const rows = await prisma.savedSearch.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ searches: rows.map((r) => ({ id: r.id, name: r.name, query: r.query, createdAt: r.createdAt })) });
});
export const POST = route(async (req: Request) => {
  const { userId, orgId } = await requireSession();
  const b = z.object({ name: z.string().trim().min(1).max(80), query: querySchema.pick({ q: true, filters: true }) }).parse(await req.json());
  const s = await prisma.savedSearch.create({ data: { name: b.name, query: b.query, userId, orgId } });
  return NextResponse.json({ search: { id: s.id, name: s.name, query: s.query } });
});
