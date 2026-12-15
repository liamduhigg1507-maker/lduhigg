import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, route } from "@/lib/auth";

// Real counts from the workspace's own activity. No invented numbers.
export const GET = route(async () => {
  const { orgId } = await requireSession();
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [saved, lists, activity30, enrich, stages, byType, org] = await Promise.all([
    prisma.savedContact.count({ where: { orgId } }),
    prisma.list.count({ where: { orgId } }),
    prisma.contactActivity.count({ where: { orgId, createdAt: { gte: since } } }),
    prisma.enrichmentRecord.groupBy({ by: ["status"], where: { orgId }, _count: true, _sum: { credits: true } }),
    prisma.savedContact.groupBy({ by: ["stage"], where: { orgId }, _count: true }),
    prisma.contactActivity.groupBy({ by: ["type"], where: { orgId, createdAt: { gte: since } }, _count: true }),
    prisma.organization.findUniqueOrThrow({ where: { id: orgId } }),
  ]);
  return NextResponse.json({
    saved, lists, activity30, credits: org.credits,
    enrichment: enrich.map((e) => ({ status: e.status, count: e._count, credits: e._sum.credits ?? 0 })),
    stages: stages.map((s) => ({ stage: s.stage, count: s._count })),
    activityByType: byType.map((a) => ({ type: a.type, count: a._count })),
  });
});
