import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireSession, route, HttpError } from "@/lib/auth";
import { companyJson, contactRow } from "@/lib/serialize";
import { CRM_STATUSES } from "@/lib/taxonomy";

type Ctx = { params: Promise<{ id: string }> };
export const GET = route(async (_req: Request, { params }: Ctx) => {
  const { orgId } = await requireSession();
  const { id } = await params;
  const c = await prisma.contact.findUnique({
    where: { id },
    include: {
      company: true,
      savedBy: { where: { orgId } },
      listMembers: { where: { list: { orgId } }, include: { list: true } },
      activities: { where: { orgId }, orderBy: { createdAt: "desc" }, take: 30, include: { user: { select: { name: true } } } },
      enrichments: { where: { orgId }, orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!c) throw new HttpError(404, "Contact not found");
  const related = await prisma.contact.findMany({ where: { companyId: c.companyId, id: { not: c.id } }, include: { company: true }, orderBy: { recommendationScore: "desc" }, take: 6 });
  const saved = c.savedBy[0];
  return NextResponse.json({
    contact: { ...contactRow(c, saved?.stage), pastTitles: c.pastTitles, languages: c.languages, keywords: c.keywords, persona: c.persona, intentTopics: c.intentTopics, yearsExperience: c.yearsExperience, monthsInRole: c.monthsInRole },
    company: companyJson(c.company),
    saved: saved ? { stage: saved.stage, notes: saved.notes, savedAt: saved.createdAt } : null,
    lists: c.listMembers.map((m) => ({ id: m.list.id, name: m.list.name, addedAt: m.addedAt })),
    activities: c.activities.map((a) => ({ id: a.id, type: a.type, detail: a.detail, by: a.user?.name ?? "System", at: a.createdAt })),
    enrichments: c.enrichments.map((e) => ({ id: e.id, provider: e.provider, status: e.status, credits: e.credits, at: e.createdAt })),
    related: related.map((r) => contactRow(r)),
  });
});

// Update CRM stage / notes for a saved contact.
export const PATCH = route(async (req: Request, { params }: Ctx) => {
  const { orgId, userId } = await requireSession();
  const { id } = await params;
  const b = z.object({ stage: z.enum(CRM_STATUSES.slice(1) as [string, ...string[]]).optional(), notes: z.string().max(5000).optional() }).parse(await req.json());
  const existing = await prisma.savedContact.findUnique({ where: { orgId_contactId: { orgId, contactId: id } } });
  if (!existing) throw new HttpError(409, "Save the contact before adding notes or a stage");
  await prisma.savedContact.update({ where: { id: existing.id }, data: b });
  const detail = b.stage && b.stage !== existing.stage ? `Stage changed to ${b.stage}` : "Notes updated";
  await prisma.contactActivity.create({ data: { orgId, userId, contactId: id, type: b.stage ? "stage" : "note", detail } });
  return NextResponse.json({ ok: true });
});
