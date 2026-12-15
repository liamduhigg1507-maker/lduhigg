import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, route } from "@/lib/auth";
import { resolveSelection } from "@/lib/selection";

export const POST = route(async (req: Request) => {
  const { orgId, userId } = await requireSession();
  const ids = await resolveSelection(await req.json(), orgId);
  const existing = new Set((await prisma.savedContact.findMany({ where: { orgId, contactId: { in: ids } }, select: { contactId: true } })).map((s) => s.contactId));
  const fresh = ids.filter((id) => !existing.has(id));
  await prisma.$transaction([
    prisma.savedContact.createMany({ data: fresh.map((contactId) => ({ orgId, contactId })), skipDuplicates: true }),
    prisma.contactActivity.createMany({ data: fresh.map((contactId) => ({ orgId, userId, contactId, type: "saved", detail: "Saved to contacts" })) }),
  ]);
  return NextResponse.json({ saved: fresh.length, alreadySaved: ids.length - fresh.length });
});

export const DELETE = route(async (req: Request) => {
  const { orgId, userId } = await requireSession();
  const ids = await resolveSelection(await req.json(), orgId);
  const r = await prisma.savedContact.deleteMany({ where: { orgId, contactId: { in: ids } } });
  await prisma.contactActivity.createMany({ data: ids.map((contactId) => ({ orgId, userId, contactId, type: "unsaved", detail: "Removed from saved contacts" })) });
  return NextResponse.json({ removed: r.count });
});
