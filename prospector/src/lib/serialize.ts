import type { Company, Contact } from "@prisma/client";
export type ContactRow = ReturnType<typeof contactRow>;
export function companyJson(c: Company) {
  return { ...c, revenue: Number(c.revenue), totalFunding: Number(c.totalFunding) };
}
export function contactRow(c: Contact & { company: Company }, savedStage?: string | null) {
  return {
    id: c.id, firstName: c.firstName, lastName: c.lastName, title: c.title, seniority: c.seniority, department: c.department,
    city: c.city, state: c.state, country: c.country, email: c.email, emailStatus: c.emailStatus, phone: c.phone, phoneStatus: c.phoneStatus,
    prospectScore: c.prospectScore, recommendationScore: c.recommendationScore, quality: c.quality, source: c.source,
    intentLevel: c.intentLevel, signals: c.signals, linkedinUrl: c.linkedinUrl, savedStage: savedStage ?? null, createdAt: c.createdAt.toISOString(),
    company: { id: c.company.id, name: c.company.name, domain: c.company.domain, industry: c.company.industry, employees: c.company.employees, revenue: Number(c.company.revenue), quality: c.company.quality },
  };
}
