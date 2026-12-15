import "server-only";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import * as T from "./taxonomy";
import { FILTER_BY_KEY, PeopleQuery, DEFAULT_QUERY, YEARS_BUCKETS, ROLE_BUCKETS, FOUNDED_BUCKETS, SCORE_BUCKETS, CREATED_BUCKETS } from "./filters";

type W = Prisma.ContactWhereInput;
const ci = (s: string) => ({ contains: s, mode: "insensitive" as const });
const DAY = 86_400_000;

const between = (min: number, max: number) => ({ gte: min, lte: max });
const yearsRange: Record<string, [number, number]> = { [YEARS_BUCKETS[0]]: [0, 2], [YEARS_BUCKETS[1]]: [3, 5], [YEARS_BUCKETS[2]]: [6, 10], [YEARS_BUCKETS[3]]: [11, 20], [YEARS_BUCKETS[4]]: [21, 99] };
const roleRange: Record<string, [number, number]> = { [ROLE_BUCKETS[0]]: [0, 5], [ROLE_BUCKETS[1]]: [6, 12], [ROLE_BUCKETS[2]]: [13, 24], [ROLE_BUCKETS[3]]: [25, 60], [ROLE_BUCKETS[4]]: [61, 9999] };
const foundedRange: Record<string, [number, number]> = { [FOUNDED_BUCKETS[0]]: [0, 1979], [FOUNDED_BUCKETS[1]]: [1980, 1999], [FOUNDED_BUCKETS[2]]: [2000, 2009], [FOUNDED_BUCKETS[3]]: [2010, 2019], [FOUNDED_BUCKETS[4]]: [2020, 9999] };
const scoreRange: Record<string, [number, number]> = { [SCORE_BUCKETS[0]]: [80, 100], [SCORE_BUCKETS[1]]: [60, 79], [SCORE_BUCKETS[2]]: [40, 59], [SCORE_BUCKETS[3]]: [0, 39] };
const createdRange = (v: string): W => {
  const now = Date.now();
  const days = { [CREATED_BUCKETS[0]]: 7, [CREATED_BUCKETS[1]]: 30, [CREATED_BUCKETS[2]]: 90, [CREATED_BUCKETS[3]]: 365 }[v];
  if (days) return { createdAt: { gte: new Date(now - days * DAY) } };
  return { createdAt: { lt: new Date(now - 365 * DAY) } };
};
const loc = (v: string): W => ({ OR: [{ city: ci(v) }, { state: { equals: v, mode: "insensitive" } }, { country: ci(v) }] });
const hq = (v: string): W => ({ company: { OR: [{ hqCity: ci(v) }, { hqState: { equals: v, mode: "insensitive" } }, { hqCountry: ci(v) }] } });

/** One condition per selected value. Values inside a filter are OR'ed; filters are AND'ed. */
function valueCondition(key: string, v: string, orgId: string): W | null {
  switch (key) {
    case "jobTitle": return { title: ci(v) };
    case "seniority": return { seniority: v };
    case "department": return { department: v };
    case "personLocation": return loc(v);
    case "name": return { AND: v.trim().split(/\s+/).map((t) => ({ OR: [{ firstName: ci(t) }, { lastName: ci(t) }] })) };
    case "keywords": return { OR: [{ keywords: { has: v.toLowerCase() } }, { company: { keywords: { has: v.toLowerCase() } } }, { title: ci(v) }] };
    case "emailStatus": return { emailStatus: v };
    case "phoneStatus": return { phoneStatus: v };
    case "yearsExperience": { const r = yearsRange[v]; return r ? { yearsExperience: between(...r) } : null; }
    case "timeInRole": { const r = roleRange[v]; return r ? { monthsInRole: between(...r) } : null; }
    case "pastTitles": return { pastTitles: { has: v } };
    case "languages": return { languages: { has: v } };
    case "companyName": return { company: { name: ci(v) } };
    case "industry": return { company: { industry: v } };
    case "companyKeywords": return { company: { keywords: { has: v.toLowerCase() } } };
    case "employeeCount": { const r = T.EMPLOYEE_RANGES.find((x) => x.key === v); return r ? { company: { employees: between(r.min, r.max) } } : null; }
    case "revenue": { const r = T.REVENUE_RANGES.find((x) => x.key === v); return r ? { company: { revenue: { gte: BigInt(r.min), lte: BigInt(r.max) } } } : null; }
    case "hqLocation": return hq(v);
    case "funding": return { company: { fundingStage: v } };
    case "technologies": return { company: { technologies: { has: v } } };
    case "foundedYear": { const r = foundedRange[v]; return r ? { company: { foundedYear: between(...r) } } : null; }
    case "growth": { const r = T.GROWTH_RANGES.find((x) => x.key === v); return r ? { company: { headcountGrowth: { gte: r.min, lte: r.max } } } : null; }
    case "website": return { company: { domain: ci(v) } };
    case "companyType": return { company: { companyType: v } };
    case "buyingIntent":
      if (v.startsWith("Topic: ")) return { intentTopics: { has: v.slice(7) } };
      return { intentLevel: v.split(" ")[0].toLowerCase().replace("no", "none") };
    case "scores": { const r = scoreRange[v]; return r ? { prospectScore: between(...r) } : null; }
    case "lists": return { listMembers: { some: { listId: v, list: { orgId } } } };
    case "persona": return { persona: v };
    case "signals": return { signals: { has: v } };
    case "crmStatus":
      return v === "Not saved" ? { savedBy: { none: { orgId } } } : { savedBy: { some: { orgId, stage: v } } };
    case "createdDate": return createdRange(v);
    default: return null;
  }
}

export function buildWhere(query: PeopleQuery, orgId: string): W {
  const and: W[] = [];
  const tokens = query.q.trim().split(/\s+/).filter(Boolean).slice(0, 6);
  for (const t of tokens) {
    and.push({ OR: [
      { firstName: ci(t) }, { lastName: ci(t) }, { title: ci(t) }, { city: ci(t) }, { country: ci(t) },
      { keywords: { has: t.toLowerCase() } },
      { company: { OR: [{ name: ci(t) }, { industry: ci(t) }, { domain: ci(t) }, { keywords: { has: t.toLowerCase() } }] } },
    ] });
  }
  for (const [key, val] of Object.entries(query.filters)) {
    if (!FILTER_BY_KEY[key]) continue;
    const inc = val.include.map((v) => valueCondition(key, v, orgId)).filter(Boolean) as W[];
    const exc = val.exclude.map((v) => valueCondition(key, v, orgId)).filter(Boolean) as W[];
    if (inc.length) and.push({ OR: inc });
    if (exc.length) and.push({ NOT: { OR: exc } });
  }
  if (query.tab === "saved") and.push({ savedBy: { some: { orgId } } });
  if (query.tab === "net_new") and.push({ savedBy: { none: { orgId } } });
  return and.length ? { AND: and } : {};
}

export function buildOrderBy(query: PeopleQuery): Prisma.ContactOrderByWithRelationInput[] {
  const d = query.sort.asc ? "asc" : "desc";
  const f = query.sort.field;
  const primary: Prisma.ContactOrderByWithRelationInput[] =
    f === "name" ? [{ lastName: d }, { firstName: d }]
    : f === "company" ? [{ company: { name: d } }]
    : f === "website" ? [{ company: { domain: d } }]
    : f === "employees" ? [{ company: { employees: d } }]
    : f === "industry" ? [{ company: { industry: d } }]
    : f === "revenue" ? [{ company: { revenue: d } }]
    : f === "location" ? [{ country: d }, { city: d }]
    : f === "email" ? [{ email: { sort: d, nulls: "last" } }]
    : f === "phone" ? [{ phone: { sort: d, nulls: "last" } }]
    : [{ [f]: d } as Prisma.ContactOrderByWithRelationInput];
  return [...primary, { id: "asc" }]; // stable tiebreak so pages never overlap
}

const filterValue = z.object({ include: z.array(z.string().max(200)).max(100), exclude: z.array(z.string().max(200)).max(100) });
export const querySchema = z.object({
  q: z.string().max(200).default(""),
  filters: z.record(z.string(), filterValue).default({}),
  tab: z.enum(["total", "net_new", "saved"]).default("total"),
  sort: z.object({ field: z.enum(["recommendationScore", "prospectScore", "name", "title", "company", "website", "email", "phone", "location", "employees", "industry", "revenue", "createdAt"]), asc: z.boolean() }).default(DEFAULT_QUERY.sort),
  page: z.number().int().min(1).max(10_000).default(1),
  pageSize: z.number().int().min(1).max(100).default(25),
});
export const parseQuery = (x: unknown): PeopleQuery => querySchema.parse(x ?? {}) as PeopleQuery;

/** Bulk-action target: explicit ids, or every result of a query (capped). */
export const selectionSchema = z.union([
  z.object({ ids: z.array(z.string()).min(1).max(10_000) }),
  z.object({ query: querySchema, limit: z.number().int().max(10_000).optional() }),
]);
export const MAX_BULK = 10_000;
