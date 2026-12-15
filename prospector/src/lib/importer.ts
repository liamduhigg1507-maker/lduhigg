import "server-only";
import { prisma } from "./db";
import type { ImportedPerson } from "./providers/types";

/** Writes imported people (CSV, manual, provider search) into the local index, creating companies by domain/name. */
export async function importPeople(people: ImportedPerson[], source: string, quality: "VERIFIED" | "UNVERIFIED") {
  let created = 0, skipped = 0;
  for (const p of people) {
    if (!p.firstName?.trim() || !p.lastName?.trim()) { skipped++; continue; }
    const domain = p.companyDomain?.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "") || null;
    const name = p.companyName?.trim() || domain || "Unknown company";
    let company = await prisma.company.findFirst({ where: domain ? { domain } : { name: { equals: name, mode: "insensitive" } } });
    if (!company) company = await prisma.company.create({ data: {
      name, domain, industry: p.industry?.trim() || "Unknown", keywords: [], employees: p.employees ?? 0, revenue: BigInt(0),
      hqCity: p.city ?? "", hqState: p.state ?? null, hqCountry: p.country ?? "", fundingStage: "Unknown", technologies: [], foundedYear: 0,
      companyType: "Unknown", source, quality,
    } });
    if (p.email && (await prisma.contact.findFirst({ where: { email: { equals: p.email, mode: "insensitive" } } }))) { skipped++; continue; }
    await prisma.contact.create({ data: {
      firstName: p.firstName.trim(), lastName: p.lastName.trim(), title: p.title?.trim() || "", seniority: "Unknown", department: "Unknown",
      city: p.city ?? "", state: p.state ?? null, country: p.country ?? "", email: p.email?.trim() || null, emailStatus: p.email ? "unverified" : "unavailable",
      phone: p.phone?.trim() || null, phoneStatus: p.phone ? "available" : "unavailable", linkedinUrl: p.linkedinUrl || null,
      yearsExperience: 0, monthsInRole: 0, pastTitles: [], languages: [], keywords: [], persona: "Unknown", signals: [], intentTopics: [], intentLevel: "none",
      prospectScore: 0, recommendationScore: 0, source, quality, companyId: company.id,
    } });
    created++;
  }
  return { created, skipped };
}
