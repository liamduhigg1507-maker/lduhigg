// Filter definitions shared by the client (UI) and the server (query builder).
import * as T from "./taxonomy";

export type FilterGroup = "person" | "company" | "additional";
export type FilterDef = {
  key: string;
  label: string;
  group: FilterGroup;
  /** options: fixed list · free: typed values with suggestions from /api/filters/options · dynamic: options come from the server */
  kind: "options" | "free" | "dynamic";
  options?: string[];
  placeholder?: string;
  excludable?: boolean;
};

export const YEARS_BUCKETS = ["0–2 years", "3–5 years", "6–10 years", "11–20 years", "20+ years"];
export const ROLE_BUCKETS = ["< 6 months", "6–12 months", "1–2 years", "2–5 years", "5+ years"];
export const FOUNDED_BUCKETS = ["Before 1980", "1980–1999", "2000–2009", "2010–2019", "2020 or later"];
export const SCORE_BUCKETS = ["Excellent (80–100)", "Good (60–79)", "Fair (40–59)", "Low (0–39)"];
export const CREATED_BUCKETS = ["Last 7 days", "Last 30 days", "Last 90 days", "Last 12 months", "Older than 12 months"];
export const INTENT_OPTIONS = ["High intent", "Medium intent", "Low intent", "No intent", ...T.INTENT_TOPICS.map((t) => `Topic: ${t}`)];

export const FILTERS: FilterDef[] = [
  { key: "jobTitle", label: "Job titles", group: "person", kind: "free", placeholder: "Search or type a title" },
  { key: "seniority", label: "Seniority", group: "person", kind: "options", options: T.SENIORITIES },
  { key: "department", label: "Department", group: "person", kind: "options", options: T.DEPARTMENTS },
  { key: "personLocation", label: "Person location", group: "person", kind: "free", placeholder: "City, state or country" },
  { key: "name", label: "Name", group: "person", kind: "free", placeholder: "Type a name and press Enter", excludable: true },
  { key: "keywords", label: "Keywords", group: "person", kind: "free", placeholder: "Type a keyword and press Enter" },
  { key: "emailStatus", label: "Email status", group: "person", kind: "options", options: T.EMAIL_STATUSES },
  { key: "phoneStatus", label: "Phone status", group: "person", kind: "options", options: T.PHONE_STATUSES },
  { key: "yearsExperience", label: "Years of experience", group: "person", kind: "options", options: YEARS_BUCKETS },
  { key: "timeInRole", label: "Time in current role", group: "person", kind: "options", options: ROLE_BUCKETS },
  { key: "pastTitles", label: "Past job titles", group: "person", kind: "dynamic", placeholder: "Search past titles" },
  { key: "languages", label: "Languages", group: "person", kind: "options", options: T.LANGUAGES },

  { key: "companyName", label: "Company", group: "company", kind: "free", placeholder: "Search companies" },
  { key: "industry", label: "Industry", group: "company", kind: "options", options: T.INDUSTRIES },
  { key: "companyKeywords", label: "Company keywords", group: "company", kind: "dynamic", placeholder: "Search keywords" },
  { key: "employeeCount", label: "# Employees", group: "company", kind: "options", options: T.EMPLOYEE_RANGES.map((r) => r.key) },
  { key: "revenue", label: "Revenue", group: "company", kind: "options", options: T.REVENUE_RANGES.map((r) => r.key) },
  { key: "hqLocation", label: "HQ location", group: "company", kind: "free", placeholder: "City, state or country" },
  { key: "funding", label: "Funding", group: "company", kind: "options", options: T.FUNDING_STAGES },
  { key: "technologies", label: "Technologies", group: "company", kind: "options", options: T.TECHNOLOGIES },
  { key: "foundedYear", label: "Founded year", group: "company", kind: "options", options: FOUNDED_BUCKETS },
  { key: "growth", label: "Headcount growth", group: "company", kind: "options", options: T.GROWTH_RANGES.map((r) => r.key) },
  { key: "website", label: "Website", group: "company", kind: "free", placeholder: "Domain contains…" },
  { key: "companyType", label: "Company type", group: "company", kind: "options", options: T.COMPANY_TYPES },

  { key: "buyingIntent", label: "Buying intent", group: "additional", kind: "options", options: INTENT_OPTIONS },
  { key: "scores", label: "Prospect score", group: "additional", kind: "options", options: SCORE_BUCKETS },
  { key: "lists", label: "Lists", group: "additional", kind: "dynamic", placeholder: "Search lists" },
  { key: "persona", label: "Persona", group: "additional", kind: "options", options: T.PERSONAS },
  { key: "signals", label: "Signals", group: "additional", kind: "options", options: T.SIGNALS },
  { key: "crmStatus", label: "CRM status", group: "additional", kind: "options", options: T.CRM_STATUSES },
  { key: "createdDate", label: "Contact created", group: "additional", kind: "options", options: CREATED_BUCKETS },
];
export const FILTER_BY_KEY = Object.fromEntries(FILTERS.map((f) => [f.key, f]));

export type FilterValue = { include: string[]; exclude: string[] };
export type SortField = "recommendationScore" | "prospectScore" | "name" | "title" | "company" | "website" | "email" | "phone" | "location" | "employees" | "industry" | "revenue" | "createdAt";
export type PeopleQuery = {
  q: string;
  filters: Record<string, FilterValue>;
  tab: "total" | "net_new" | "saved";
  sort: { field: SortField; asc: boolean };
  page: number;
  pageSize: number;
};
export const DEFAULT_QUERY: PeopleQuery = { q: "", filters: {}, tab: "total", sort: { field: "recommendationScore", asc: false }, page: 1, pageSize: 25 };
export const PAGE_SIZES = [10, 25, 50, 100];
export const activeFilterCount = (f: Record<string, FilterValue>) =>
  Object.values(f).reduce((n, v) => n + (v.include.length + v.exclude.length > 0 ? 1 : 0), 0);
