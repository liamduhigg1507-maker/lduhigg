// Shared vocabularies used by the demo seed, the filter UI and the search API.
export const SENIORITIES = ["Owner", "Founder", "C-Suite", "Partner", "VP", "Head", "Director", "Manager", "Senior", "Entry", "Intern"];
export const DEPARTMENTS = ["Engineering", "Sales", "Marketing", "Finance", "Operations", "Human Resources", "Product", "Design", "Customer Success", "Legal", "IT", "Executive"];
export const EMAIL_STATUSES = ["verified", "likely", "unverified", "unavailable"];
export const PHONE_STATUSES = ["available", "requested", "unavailable"];
export const INDUSTRIES = ["Software", "Financial Services", "Healthcare", "Retail", "Construction", "Hospitality", "Education", "Manufacturing", "Logistics", "Real Estate", "Marketing & Advertising", "Legal Services", "Food & Beverage", "Energy", "Telecommunications", "Media", "Non-profit", "Professional Services"];
export const FUNDING_STAGES = ["Bootstrapped", "Seed", "Series A", "Series B", "Series C", "Series D+", "Private Equity", "Public"];
export const COMPANY_TYPES = ["Private", "Public", "Non-profit", "Government", "Partnership", "Sole trader"];
export const TECHNOLOGIES = ["Salesforce", "HubSpot", "Shopify", "WordPress", "AWS", "Google Cloud", "Azure", "Stripe", "Zendesk", "Slack", "Microsoft 365", "Google Workspace", "Xero", "Square", "Intercom", "Segment", "Snowflake", "React", "Kubernetes", "Mailchimp"];
export const LANGUAGES = ["English", "Spanish", "French", "German", "Mandarin", "Cantonese", "Japanese", "Portuguese", "Italian", "Arabic", "Hindi", "Vietnamese", "Greek", "Korean"];
export const PERSONAS = ["Economic buyer", "Technical buyer", "Champion", "End user", "Influencer"];
export const SIGNALS = ["Recent job change", "New funding", "Hiring surge", "Rapid growth", "New office", "Leadership change", "Website visit", "Tech install"];
export const INTENT_TOPICS = ["CRM software", "Sales engagement", "Data enrichment", "Marketing automation", "Cloud migration", "Cybersecurity", "Payroll", "Website redesign", "E-commerce platform", "Customer support"];
export const INTENT_LEVELS = ["high", "medium", "low", "none"];
export const CRM_STATUSES = ["Not saved", "New", "Contacted", "Qualified", "Customer", "Not interested"];

export const LOCATIONS: { city: string; state: string; country: string }[] = [
  { city: "Sydney", state: "NSW", country: "Australia" }, { city: "Melbourne", state: "VIC", country: "Australia" },
  { city: "Brisbane", state: "QLD", country: "Australia" }, { city: "Perth", state: "WA", country: "Australia" },
  { city: "Adelaide", state: "SA", country: "Australia" }, { city: "Auckland", state: "", country: "New Zealand" },
  { city: "San Francisco", state: "CA", country: "United States" }, { city: "New York", state: "NY", country: "United States" },
  { city: "Austin", state: "TX", country: "United States" }, { city: "Chicago", state: "IL", country: "United States" },
  { city: "Seattle", state: "WA", country: "United States" }, { city: "Boston", state: "MA", country: "United States" },
  { city: "Toronto", state: "ON", country: "Canada" }, { city: "Vancouver", state: "BC", country: "Canada" },
  { city: "London", state: "", country: "United Kingdom" }, { city: "Manchester", state: "", country: "United Kingdom" },
  { city: "Dublin", state: "", country: "Ireland" }, { city: "Berlin", state: "", country: "Germany" },
  { city: "Paris", state: "", country: "France" }, { city: "Amsterdam", state: "", country: "Netherlands" },
  { city: "Singapore", state: "", country: "Singapore" }, { city: "Tokyo", state: "", country: "Japan" },
];

export const EMPLOYEE_RANGES = [
  { key: "1-10", min: 1, max: 10 }, { key: "11-50", min: 11, max: 50 }, { key: "51-200", min: 51, max: 200 },
  { key: "201-500", min: 201, max: 500 }, { key: "501-1000", min: 501, max: 1000 }, { key: "1001-5000", min: 1001, max: 5000 },
  { key: "5001+", min: 5001, max: 10_000_000 },
];
export const REVENUE_RANGES = [
  { key: "< $1M", min: 0, max: 999_999 }, { key: "$1M–$10M", min: 1_000_000, max: 9_999_999 },
  { key: "$10M–$50M", min: 10_000_000, max: 49_999_999 }, { key: "$50M–$100M", min: 50_000_000, max: 99_999_999 },
  { key: "$100M–$500M", min: 100_000_000, max: 499_999_999 }, { key: "$500M–$1B", min: 500_000_000, max: 999_999_999 },
  { key: "$1B+", min: 1_000_000_000, max: Number.MAX_SAFE_INTEGER },
];
export const GROWTH_RANGES = [
  { key: "Shrinking", min: -100, max: -0.01 }, { key: "0–10%", min: 0, max: 10 }, { key: "10–25%", min: 10.01, max: 25 },
  { key: "25–50%", min: 25.01, max: 50 }, { key: "50%+", min: 50.01, max: 10_000 },
];
