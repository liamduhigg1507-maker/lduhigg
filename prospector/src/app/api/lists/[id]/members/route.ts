import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, route, HttpError } from "@/lib/auth";
import { resolveSelection } from "@/lib/selection";

type Ctx = { params: Promise<{ id: string }> };
export const POST = route(async (req: Request, { params }: Ctx) => {
  const { orgId, userId } = await requireSession(); const { id } = await params;
  const list = await prisma.list.findFirst({ where: { id, orgId } });
  if (!list) throw new HttpError(404, "List not found");
  const ids = await resolveSelection(await req.json(), orgId);
  const r = await prisma.listMember.createMany({ data: ids.map((contactId) => ({ listId: id, contactId })), skipDuplicates: true });
  await prisma.contactActivity.createMany({ data: ids.map((contactId) => ({ orgId, userId, contactId, type: "list", detail: `Added to list “${list.name}”` })) });
  return NextResponse.json({ added: r.count, alreadyInList: ids.length - r.count });
});
export const DELETE = route(async (req: Request, { params }: Ctx) => {
  const { orgId, userId } = await requireSession(); const { id } = await params;
  const list = await prisma.list.findFirst({ where: { id, orgId } });
  if (!list) throw new HttpError(404, "List not found");
  const ids = await resolveSelection(await req.json(), orgId);
  const r = await prisma.listMember.deleteMany({ where: { listId: id, contactId: { in: ids } } });
  await prisma.contactActivity.createMany({ data: ids.map((contactId) => ({ orgId, userId, contactId, type: "list", detail: `Removed from list “${list.name}”` })) });
  return NextResponse.json({ removed: r.count });
});
