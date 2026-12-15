import type { Company, Contact } from "@prisma/client";

export type EnrichOutcome =
  | { status: "success"; fields: Partial<Pick<Contact, "email" | "emailStatus" | "phone" | "phoneStatus" | "linkedinUrl" | "title">>; credits: number; quality: "ENRICHED" | "VERIFIED" }
  | { status: "no_match" | "not_configured" | "error"; message: string; credits: number };

export type ImportedPerson = {
  firstName: string; lastName: string; title?: string; email?: string; phone?: string; linkedinUrl?: string;
  city?: string; state?: string; country?: string; companyName?: string; companyDomain?: string; industry?: string; employees?: number;
};

export interface DataProvider {
  id: string;
  name: string;
  description: string;
  /** What this provider can do. The UI only offers actions a provider supports. */
  capabilities: ("search" | "enrich" | "import")[];
  /** Data-quality label applied to records this provider creates. */
  quality: "VERIFIED" | "UNVERIFIED" | "DEMO" | "ENRICHED";
  isConfigured(): boolean;
  setupHint: string;
  enrich?(contact: Contact & { company: Company }): Promise<EnrichOutcome>;
  searchPeople?(params: { titles?: string[]; locations?: string[]; keywords?: string; page?: number }): Promise<ImportedPerson[]>;
}
