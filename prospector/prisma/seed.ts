/* Seeds clearly-labelled SYNTHETIC demo data. No real people or companies.
   Company domains use the reserved .example TLD; phones use fictional 555-01xx numbers. */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import * as T from "../src/lib/taxonomy";

const prisma = new PrismaClient();
let seed = 42;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = <X,>(a: X[]) => a[Math.floor(rnd() * a.length)];
const pickN = <X,>(a: X[], n: number) => { const c = [...a]; const out: X[] = []; while (out.length < n && c.length) out.push(c.splice(Math.floor(rnd() * c.length), 1)[0]); return out; };
const int = (a: number, b: number) => Math.floor(a + rnd() * (b - a + 1));

const FIRST = ["Ava","Liam","Noah","Mia","Olivia","Ethan","Zoe","Lucas","Chloe","Jack","Isla","Leo","Grace","Oscar","Ruby","Henry","Ella","Arlo","Sofia","Mason","Aria","Hugo","Ivy","Felix","Nina","Theo","Maya","Kai","Layla","Owen","Priya","Ravi","Mei","Hiro","Yuki","Omar","Fatima","Diego","Lucia","Mateo","Elena","Jonas","Freya","Sven","Amara","Kofi","Tane","Aroha","Sam","Alex"];
const LAST = ["Abbott","Barker","Castell","Dunmore","Ellery","Fairbanks","Galloway","Hartley","Ingram","Jarvis","Kendrick","Lockwood","Merriman","Northcott","Oakes","Pemberton","Quill","Radcliffe","Sterling","Thorne","Underhill","Vance","Whitlock","Yardley","Ashford","Brennan","Calloway","Draper","Easton","Fenwick","Garrity","Holloway","Iverson","Jessop","Kilbride","Larkin","Marchetti","Nakamura","Okafor","Patel","Quintero","Rasmussen","Sato","Tremblay","Ueda","Valdez","Wainwright","Xu","Yilmaz","Zielinski"];
const P1 = ["North","Blue","Bright","Iron","Silver","Harbour","Cedar","Summit","Copper","Vector","Lumen","Atlas","Kestrel","Maple","Pioneer","Quartz","River","Signal","Tidal","Willow","Orbit","Nimbus","Ember","Granite","Juniper"];
const P2 = ["stone","field","line","works","path","point","gate","wave","forge","leaf","bridge","crest","dale","light","mark","peak","port","ridge","spring","wood"];
const SUFFIX: Record<string, string[]> = {
  Software: ["Labs", "Software", "Cloud", "AI"], "Financial Services": ["Capital", "Finance", "Partners"], Healthcare: ["Health", "Clinics", "Medical"],
  Retail: ["Supply Co", "Goods", "Store"], Construction: ["Builders", "Construction", "Group"], Hospitality: ["Hospitality", "Hotels", "Venues"],
  Education: ["Academy", "Learning", "Institute"], Manufacturing: ["Industries", "Manufacturing", "Fabrication"], Logistics: ["Freight", "Logistics", "Transport"],
  "Real Estate": ["Property", "Realty", "Estates"], "Marketing & Advertising": ["Creative", "Media", "Agency"], "Legal Services": ["Legal", "Lawyers", "Law"],
  "Food & Beverage": ["Foods", "Kitchen", "Brewing"], Energy: ["Energy", "Power", "Solar"], Telecommunications: ["Telecom", "Networks", "Connect"],
  Media: ["Studios", "Media", "Publishing"], "Non-profit": ["Foundation", "Trust", "Alliance"], "Professional Services": ["Consulting", "Advisory", "Partners"],
};
const KEYWORDS: Record<string, string[]> = {
  Software: ["saas", "b2b", "api", "analytics", "devtools", "ai"], "Financial Services": ["payments", "lending", "wealth", "insurance"],
  Healthcare: ["telehealth", "clinics", "medtech", "aged care"], Retail: ["ecommerce", "fashion", "homewares", "d2c"],
  Construction: ["residential", "commercial", "renovation", "civil"], Hospitality: ["hotels", "events", "cafés", "catering"],
  Education: ["edtech", "training", "tutoring", "vocational"], Manufacturing: ["industrial", "packaging", "electronics", "metal"],
  Logistics: ["freight", "warehousing", "last mile", "3pl"], "Real Estate": ["property management", "commercial leasing", "proptech"],
  "Marketing & Advertising": ["branding", "seo", "paid media", "content"], "Legal Services": ["corporate law", "property law", "ip"],
  "Food & Beverage": ["coffee", "craft beer", "bakery", "fmcg"], Energy: ["solar", "renewables", "battery storage"],
  Telecommunications: ["broadband", "mobile", "5g"], Media: ["podcasts", "video", "publishing"], "Non-profit": ["community", "charity", "advocacy"],
  "Professional Services": ["accounting", "consulting", "recruitment", "it services"],
};
const TITLES: Record<string, string[]> = {
  Engineering: ["Software Engineer", "Engineering Manager", "Staff Engineer", "DevOps Engineer", "QA Lead"],
  Sales: ["Account Executive", "Sales Manager", "Sales Development Representative", "Business Development Manager"],
  Marketing: ["Marketing Manager", "Growth Marketer", "Content Lead", "Brand Manager", "Demand Generation Manager"],
  Finance: ["Financial Controller", "Finance Manager", "Accountant", "FP&A Analyst"], Operations: ["Operations Manager", "General Manager", "Office Manager", "Supply Chain Lead"],
  "Human Resources": ["HR Business Partner", "Talent Acquisition Lead", "People & Culture Manager"], Product: ["Product Manager", "Product Owner", "Product Analyst"],
  Design: ["Product Designer", "UX Researcher", "Creative Director"], "Customer Success": ["Customer Success Manager", "Account Manager", "Support Lead"],
  Legal: ["Legal Counsel", "Compliance Manager", "Paralegal"], IT: ["IT Manager", "Systems Administrator", "IT Support Specialist"],
  Executive: ["Chief Executive Officer", "Chief Operating Officer", "Managing Director", "Founder"],
};
const prefixFor = (s: string, dept: string) =>
  s === "C-Suite" ? (dept === "Finance" ? "Chief Financial Officer" : dept === "Engineering" ? "Chief Technology Officer" : dept === "Marketing" ? "Chief Marketing Officer" : "Chief Executive Officer")
  : s === "VP" ? `VP of ${dept}` : s === "Head" ? `Head of ${dept}` : s === "Director" ? `${dept} Director`
  : s === "Owner" ? "Owner" : s === "Founder" ? pick(["Founder", "Co-Founder"]) : s === "Partner" ? "Partner" : null;

async function main() {
  const COMPANIES = Number(process.env.SEED_COMPANIES ?? 1500);
  const CONTACTS = Number(process.env.SEED_CONTACTS ?? 25000);
  console.log(`Seeding ${COMPANIES} companies / ${CONTACTS} contacts (synthetic demo data)…`);
  await prisma.$transaction([
    prisma.enrichmentRecord.deleteMany(), prisma.contactActivity.deleteMany(), prisma.listMember.deleteMany(), prisma.list.deleteMany(),
    prisma.savedContact.deleteMany(), prisma.savedSearch.deleteMany(), prisma.filterConfiguration.deleteMany(),
    prisma.contact.deleteMany(), prisma.company.deleteMany(), prisma.user.deleteMany(), prisma.organization.deleteMany(),
  ]);

  const org = await prisma.organization.create({ data: { name: "Demo Workspace", credits: 500 } });
  const user = await prisma.user.create({ data: { email: "demo@fieldline.example", name: "Demo User", orgId: org.id, passwordHash: await bcrypt.hash("demo1234", 10) } });

  const used = new Set<string>();
  const companies = [];
  for (let i = 0; i < COMPANIES; i++) {
    const industry = pick(T.INDUSTRIES);
    let name = "";
    do name = `${pick(P1)}${pick(P2)} ${pick(SUFFIX[industry])}`; while (used.has(name));
    used.add(name);
    const size = pick(T.EMPLOYEE_RANGES.slice(0, 7));
    const employees = int(size.min, Math.min(size.max, 20000));
    const revenue = Math.round(employees * int(60_000, 400_000));
    const loc = pick(T.LOCATIONS);
    const funding = employees > 3000 && rnd() > 0.4 ? "Public" : pick(T.FUNDING_STAGES.slice(0, 7));
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "");
    companies.push({
      id: `co_${i.toString().padStart(5, "0")}`, name, domain: `${slug}.example`, industry,
      description: `${name} is a fictional ${industry.toLowerCase()} business in ${loc.city} used as demo data. It focuses on ${pickN(KEYWORDS[industry], 2).join(" and ")}.`,
      keywords: pickN(KEYWORDS[industry], int(2, 4)), employees, revenue: BigInt(revenue), hqCity: loc.city, hqState: loc.state || null, hqCountry: loc.country,
      fundingStage: funding, totalFunding: BigInt(funding === "Bootstrapped" ? 0 : int(1, 400) * 1_000_000),
      technologies: pickN(T.TECHNOLOGIES, int(2, 7)), foundedYear: int(1965, 2024), headcountGrowth: Math.round((rnd() * 90 - 15) * 10) / 10,
      companyType: funding === "Public" ? "Public" : industry === "Non-profit" ? "Non-profit" : pick(["Private", "Private", "Private", "Partnership", "Sole trader", "Government"]),
      phone: `+1 555-01${int(0, 99).toString().padStart(2, "0")}`,
    });
  }
  await prisma.company.createMany({ data: companies });

  const batch: any[] = [];
  const now = Date.now();
  for (let i = 0; i < CONTACTS; i++) {
    const co = pick(companies);
    const first = pick(FIRST), last = pick(LAST);
    const dept = pick(T.DEPARTMENTS);
    const seniority = co.employees <= 10 && rnd() > 0.5 ? pick(["Owner", "Founder"]) : pick(T.SENIORITIES);
    const title = prefixFor(seniority, dept) ?? `${seniority === "Senior" ? "Senior " : seniority === "Intern" ? "Intern, " : ""}${pick(TITLES[dept])}`;
    const emailStatus = pick(["verified", "verified", "verified", "likely", "unverified", "unavailable"]);
    const phoneStatus = pick(["available", "available", "requested", "unavailable"]);
    const loc = rnd() > 0.25 ? { city: co.hqCity, state: co.hqState ?? "", country: co.hqCountry } : pick(T.LOCATIONS);
    const years = int(0, 35);
    const intent = pick(T.INTENT_LEVELS);
    const prospect = int(5, 99);
    const persona = ["C-Suite", "Owner", "Founder", "VP"].includes(seniority) ? "Economic buyer"
      : dept === "Engineering" || dept === "IT" ? pick(["Technical buyer", "End user", "Influencer"]) : pick(T.PERSONAS);
    batch.push({
      firstName: first, lastName: last, title, seniority, department: dept, city: loc.city, state: loc.state || null, country: loc.country,
      email: emailStatus === "unavailable" ? null : `${first}.${last}`.toLowerCase() + `@${co.domain}`, emailStatus,
      phone: phoneStatus === "available" ? `+1 555-01${int(0, 99).toString().padStart(2, "0")}` : null, phoneStatus,
      linkedinUrl: null, yearsExperience: years, monthsInRole: int(1, Math.max(2, Math.min(years * 12, 180))),
      pastTitles: pickN(Object.values(TITLES).flat(), int(0, 3)), languages: ["English", ...pickN(T.LANGUAGES.slice(1), int(0, 2))],
      keywords: pickN(KEYWORDS[co.industry], int(1, 3)), persona, signals: rnd() > 0.55 ? pickN(T.SIGNALS, int(1, 2)) : [],
      intentTopics: intent === "none" ? [] : pickN(T.INTENT_TOPICS, int(1, 3)), intentLevel: intent,
      prospectScore: prospect, recommendationScore: Math.min(100, Math.round(prospect * 0.6 + (intent === "high" ? 30 : intent === "medium" ? 18 : 6) + rnd() * 10)),
      companyId: co.id, createdAt: new Date(now - int(0, 720) * 86_400_000),
    });
    if (batch.length === 5000 || i === CONTACTS - 1) { await prisma.contact.createMany({ data: batch }); batch.length = 0; process.stdout.write("."); }
  }

  const sample = await prisma.contact.findMany({ take: 40, orderBy: { recommendationScore: "desc" } });
  const list = await prisma.list.create({ data: { name: "Q1 outreach (demo)", orgId: org.id } });
  await prisma.listMember.createMany({ data: sample.slice(0, 15).map((c) => ({ listId: list.id, contactId: c.id })) });
  await prisma.list.create({ data: { name: "Sydney hospitality (demo)", orgId: org.id } });
  await prisma.savedContact.createMany({ data: sample.slice(0, 25).map((c, i) => ({ orgId: org.id, contactId: c.id, stage: T.CRM_STATUSES[1 + (i % 5)] })) });
  await prisma.contactActivity.createMany({ data: sample.slice(0, 25).map((c) => ({ orgId: org.id, contactId: c.id, userId: user.id, type: "saved", detail: "Saved to contacts (seed)" })) });
  await prisma.savedSearch.create({ data: { name: "Sydney decision makers", orgId: org.id, userId: user.id, query: { q: "", filters: { personLocation: { include: ["Sydney"], exclude: [] }, seniority: { include: ["Owner", "Founder", "C-Suite", "Director"], exclude: [] } } } } });
  console.log("\nDone. Login: demo@fieldline.example / demo1234");
}
main().finally(() => prisma.$disconnect());
