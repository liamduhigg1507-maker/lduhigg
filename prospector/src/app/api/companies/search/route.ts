import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireSession, route } from "@/lib/auth";
import { companyJson } from "@/lib/serialize";

export const POST = route(async (req: Request) => {
  await requireSession();
  const b = z.object({ q: z.string().max(200).default(""), industry: z.array(z.string()).default([]), page: z.number().int().min(1).default(1), pageSize: z.number().int().min(1).max(100).default(25),
    sort: z.enum(["name", "employees", "revenue", "foundedYear", "headcountGrowth"]).default("employees"), asc: z.boolean().default(false) }).parse(await req.json());
  const where: Prisma.CompanyWhereInput = { AND: [
    b.q ? { OR: [{ name: { contains: b.q, mode: "insensitive" } }, { domain: { contains: b.q, mode: "insensitive" } }, { keywords: { has: b.q.toLowerCase() } }, { hqCity: { contains: b.q, mode: "insensitive" } }] } : {},
    b.industry.length ? { industry: { in: b.industry } } : {},
  ] };
  const [rows, total] = await prisma.$transaction([
    prisma.company.findMany({ where, orderBy: [{ [b.sort]: b.asc ? "asc" : "desc" }, { id: "asc" }], skip: (b.page - 1) * b.pageSize, take: b.pageSize, include: { _count: { select: { contacts: true } } } }),
    prisma.company.count({ where }),
  ]);
  return NextResponse.json({ rows: rows.map((r) => ({ ...companyJson(r), contactCount: r._count.contacts })), total });
});
