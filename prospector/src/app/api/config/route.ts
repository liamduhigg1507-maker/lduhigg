import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireSession, route } from "@/lib/auth";

// Stores per-workspace UI configuration, e.g. key "peopleTable" → { hidden: [...], widths: {...} }.
export const GET = route(async (req: Request) => {
  const { orgId } = await requireSession();
  const key = new URL(req.url).searchParams.get("key") ?? "";
  const row = await prisma.filterConfiguration.findUnique({ where: { orgId_key: { orgId, key } } });
  return NextResponse.json({ value: row?.value ?? null });
});
export const PUT = route(async (req: Request) => {
  const { orgId } = await requireSession();
  const { key, value } = z.object({ key: z.string().min(1).max(60), value: z.any() }).parse(await req.json());
  if (JSON.stringify(value).length > 20_000) return NextResponse.json({ error: "Too large" }, { status: 413 });
  await prisma.filterConfiguration.upsert({ where: { orgId_key: { orgId, key } }, create: { orgId, key, value }, update: { value } });
  return NextResponse.json({ ok: true });
});
