import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, route, HttpError } from "@/lib/auth";
import { resolveSelection } from "@/lib/selection";
import { defaultEnricher } from "@/lib/providers";

const MAX = 200;
export const POST = route(async (req: Request) => {
  const { orgId, userId } = await requireSession();
  const ids = (await resolveSelection(await req.json(), orgId));
  if (ids.length > MAX) throw new HttpError(400, `Enrich up to ${MAX} contacts at a time`);
  const org = await prisma.organization.findUniqueOrThrow({ where: { id: orgId } });
  if (org.credits < ids.length) throw new HttpError(402, `Not enough credits: ${org.credits} left, ${ids.length} needed`);
  const provider = defaultEnricher();
  const contacts = await prisma.contact.findMany({ where: { id: { in: ids } }, include: { company: true } });
  const summary = { success: 0, no_match: 0, not_configured: 0, error: 0, credits: 0, provider: provider.name };
  for (const c of contacts) {
    const r = await provider.enrich!(c);
    summary[r.status]++; summary.credits += r.credits;
    if (r.status === "success") {
      const fields = Object.fromEntries(Object.entries(r.fields).filter(([, v]) => v !== undefined));
      await prisma.contact.update({ where: { id: c.id }, data: { ...fields, quality: r.quality } });
    }
    await prisma.enrichmentRecord.create({ data: { orgId, contactId: c.id, provider: provider.id, status: r.status, credits: r.credits, fields: r.status === "success" ? r.fields : { message: r.message } } });
    await prisma.contactActivity.create({ data: { orgId, userId, contactId: c.id, type: "enrich", detail: r.status === "success" ? `Enriched via ${provider.name}` : `Enrichment: ${r.message}` } });
  }
  if (summary.credits) await prisma.organization.update({ where: { id: orgId }, data: { credits: { decrement: summary.credits } } });
  return NextResponse.json(summary);
});
