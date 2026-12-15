import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireSession, route } from "@/lib/auth";
import { LOCATIONS } from "@/lib/taxonomy";

// Suggestions for searchable filters. Always server-side and limited.
export const GET = route(async (req: Request) => {
  const { orgId } = await requireSession();
  const u = new URL(req.url);
  const key = u.searchParams.get("key") ?? "";
  const q = (u.searchParams.get("q") ?? "").trim().slice(0, 100);
  const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  let options: { value: string; label: string; count?: number }[] = [];

  if (key === "jobTitle") {
    const rows = await prisma.$queryRaw<{ v: string; n: bigint }[]>`SELECT title v, COUNT(*) n FROM "Contact" WHERE title ILIKE ${like} GROUP BY title ORDER BY n DESC LIMIT 20`;
    options = rows.map((r) => ({ value: r.v, label: r.v, count: Number(r.n) }));
  } else if (key === "pastTitles") {
    const rows = await prisma.$queryRaw<{ v: string; n: bigint }[]>`SELECT t v, COUNT(*) n FROM "Contact", unnest("pastTitles") t WHERE t ILIKE ${like} GROUP BY t ORDER BY n DESC LIMIT 20`;
    options = rows.map((r) => ({ value: r.v, label: r.v, count: Number(r.n) }));
  } else if (key === "companyKeywords" || key === "keywords") {
    const rows = await prisma.$queryRaw<{ v: string; n: bigint }[]>`SELECT k v, COUNT(*) n FROM "Company", unnest(keywords) k WHERE k ILIKE ${like} GROUP BY k ORDER BY n DESC LIMIT 20`;
    options = rows.map((r) => ({ value: r.v, label: r.v, count: Number(r.n) }));
  } else if (key === "companyName" || key === "website") {
    const col = key === "website" ? Prisma.sql`domain` : Prisma.sql`name`;
    const rows = await prisma.$queryRaw<{ v: string }[]>`SELECT ${col} v FROM "Company" WHERE ${col} ILIKE ${like} ORDER BY ${col} LIMIT 20`;
    options = rows.map((r) => ({ value: r.v, label: r.v }));
  } else if (key === "personLocation" || key === "hqLocation") {
    const all = new Set<string>();
    LOCATIONS.forEach((l) => { all.add(l.city); all.add(l.country); if (l.state) all.add(l.state); });
    options = [...all].filter((v) => v.toLowerCase().includes(q.toLowerCase())).sort().slice(0, 25).map((v) => ({ value: v, label: v }));
  } else if (key === "name") {
    const rows = await prisma.$queryRaw<{ v: string }[]>`SELECT DISTINCT "firstName" || ' ' || "lastName" v FROM "Contact" WHERE "firstName" || ' ' || "lastName" ILIKE ${like} LIMIT 15`;
    options = rows.map((r) => ({ value: r.v, label: r.v }));
  } else if (key === "lists") {
    const lists = await prisma.list.findMany({ where: { orgId, name: { contains: q, mode: "insensitive" } }, include: { _count: { select: { members: true } } }, orderBy: { name: "asc" } });
    options = lists.map((l) => ({ value: l.id, label: l.name, count: l._count.members }));
  }
  return NextResponse.json({ options });
});
