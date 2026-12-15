import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, route, HttpError } from "@/lib/auth";
export const DELETE = route(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { userId } = await requireSession(); const { id } = await params;
  const r = await prisma.savedSearch.deleteMany({ where: { id, userId } });
  if (!r.count) throw new HttpError(404, "Saved search not found");
  return NextResponse.json({ ok: true });
});
