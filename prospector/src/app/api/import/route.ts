import { NextResponse } from "next/server";
import Papa from "papaparse";
import { requireSession, route, HttpError } from "@/lib/auth";
import { importPeople } from "@/lib/importer";
import type { ImportedPerson } from "@/lib/providers/types";

// Accepts CSV text. Header names are matched loosely (e.g. "First Name", "first_name").
const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const MAP: Record<string, keyof ImportedPerson> = {
  firstname: "firstName", lastname: "lastName", title: "title", jobtitle: "title", email: "email", phone: "phone",
  linkedin: "linkedinUrl", linkedinurl: "linkedinUrl", city: "city", state: "state", country: "country",
  company: "companyName", companyname: "companyName", website: "companyDomain", domain: "companyDomain", industry: "industry", employees: "employees",
};
export const POST = route(async (req: Request) => {
  await requireSession();
  const text = await req.text();
  if (text.length > 2_000_000) throw new HttpError(413, "CSV too large (2 MB max)");
  const parsed = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });
  if (!parsed.data.length) throw new HttpError(400, "No rows found in CSV");
  const people = parsed.data.slice(0, 5000).map((row) => {
    const p: any = {};
    for (const [k, v] of Object.entries(row)) { const f = MAP[norm(k)]; if (f) p[f] = f === "employees" ? Number(v) || undefined : v; }
    return p as ImportedPerson;
  });
  return NextResponse.json(await importPeople(people, "csv", "UNVERIFIED"));
});
