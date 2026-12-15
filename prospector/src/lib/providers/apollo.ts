import "server-only";
import type { DataProvider, ImportedPerson } from "./types";

// Official Apollo REST API. Needs APOLLO_API_KEY (server-side only) and a plan with API access.
// Not exercised in development here because no key is configured; check responses against Apollo's API docs before relying on it.
const BASE = "https://api.apollo.io/api/v1";
const headers = () => ({ "Content-Type": "application/json", "Cache-Control": "no-cache", "X-Api-Key": process.env.APOLLO_API_KEY ?? "" });

export const apolloProvider: DataProvider = {
  id: "apollo",
  name: "Apollo API",
  description: "Person enrichment and people search through Apollo's official API, subject to your plan, API permissions and terms.",
  capabilities: ["enrich", "search"],
  quality: "VERIFIED",
  isConfigured: () => Boolean(process.env.APOLLO_API_KEY),
  setupHint: "Add APOLLO_API_KEY to the server's .env and restart. The key never reaches the browser.",
  async enrich(c) {
    if (!this.isConfigured()) return { status: "not_configured", message: "Apollo API key not configured.", credits: 0 };
    const res = await fetch(`${BASE}/people/match`, {
      method: "POST", headers: headers(),
      body: JSON.stringify({ first_name: c.firstName, last_name: c.lastName, organization_name: c.company.name, domain: c.company.domain ?? undefined, reveal_personal_emails: false }),
    });
    if (!res.ok) return { status: "error", message: `Apollo returned ${res.status}`, credits: 0 };
    const p = (await res.json())?.person;
    if (!p) return { status: "no_match", message: "No match found.", credits: 0 };
    return {
      status: "success", credits: 1, quality: "VERIFIED",
      fields: { email: p.email ?? undefined, emailStatus: p.email_status ?? undefined, linkedinUrl: p.linkedin_url ?? undefined, title: p.title ?? undefined },
    };
  },
  async searchPeople({ titles, locations, keywords, page = 1 }) {
    if (!this.isConfigured()) throw new Error("Apollo API key not configured.");
    const res = await fetch(`${BASE}/mixed_people/api_search`, {
      method: "POST", headers: headers(),
      body: JSON.stringify({ person_titles: titles, person_locations: locations, q_keywords: keywords, page, per_page: 25 }),
    });
    if (!res.ok) throw new Error(`Apollo returned ${res.status}`);
    const people: any[] = (await res.json())?.people ?? [];
    return people.map<ImportedPerson>((p) => ({
      firstName: p.first_name ?? "", lastName: p.last_name ?? p.last_name_obfuscated ?? "", title: p.title, linkedinUrl: p.linkedin_url,
      city: p.city, state: p.state, country: p.country, companyName: p.organization?.name, companyDomain: p.organization?.primary_domain,
    }));
  },
};
