import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireSession, route, HttpError } from "@/lib/auth";

export const GET = route(async () => {
  const { orgId } = await requireSession();
  const lists = await prisma.list.findMany({ where: { orgId }, include: { _count: { select: { members: true } } }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ lists: lists.map((l) => ({ id: l.id, name: l.name, count: l._count.members, createdAt: l.createdAt })) });
});
export const POST = route(async (req: Request) => {
  const { orgId } = await requireSession();
  const { name } = z.object({ name: z.string().trim().min(1).max(80) }).parse(await req.json());
  if (await prisma.list.findUnique({ where: { orgId_name: { orgId, name } } })) throw new HttpError(409, "A list with that name already exists");
  const list = await prisma.list.create({ data: { orgId, name } });
  return NextResponse.json({ list: { id: list.id, name: list.name, count: 0 } });
});
