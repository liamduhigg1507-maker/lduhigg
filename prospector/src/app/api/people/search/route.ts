import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, route } from "@/lib/auth";
import { buildOrderBy, buildWhere, parseQuery } from "@/lib/search";
import { contactRow } from "@/lib/serialize";

export const POST = route(async (req: Request) => {
  const { orgId } = await requireSession();
  const q = parseQuery(await req.json());
  const where = buildWhere(q, orgId);
  const tabWhere = (tab: "total" | "net_new" | "saved") => buildWhere({ ...q, tab }, orgId);
  const [rows, total, tTotal, tNew, tSaved] = await prisma.$transaction([
    prisma.contact.findMany({
      where, orderBy: buildOrderBy(q), skip: (q.page - 1) * q.pageSize, take: q.pageSize,
      include: { company: true, savedBy: { where: { orgId }, select: { stage: true } } },
    }),
    prisma.contact.count({ where }),
    prisma.contact.count({ where: tabWhere("total") }),
    prisma.contact.count({ where: tabWhere("net_new") }),
    prisma.contact.count({ where: tabWhere("saved") }),
  ]);
  return NextResponse.json({
    rows: rows.map((r) => contactRow(r, r.savedBy[0]?.stage)), total, page: q.page, pageSize: q.pageSize,
    tabs: { total: tTotal, net_new: tNew, saved: tSaved },
  });
});
