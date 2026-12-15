import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireSession, route, HttpError } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };
async function own(id: string, orgId: string) {
  const l = await prisma.list.findFirst({ where: { id, orgId } });
  if (!l) throw new HttpError(404, "List not found");
  return l;
}
export const PATCH = route(async (req: Request, { params }: Ctx) => {
  const { orgId } = await requireSession(); const { id } = await params; await own(id, orgId);
  const { name } = z.object({ name: z.string().trim().min(1).max(80) }).parse(await req.json());
  await prisma.list.update({ where: { id }, data: { name } });
  return NextResponse.json({ ok: true });
});
export const DELETE = route(async (_req: Request, { params }: Ctx) => {
  const { orgId } = await requireSession(); const { id } = await params; await own(id, orgId);
  await prisma.list.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
