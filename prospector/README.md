# Fieldline: B2B people search

An original prospecting workspace for searching, filtering, saving, listing, enriching and exporting B2B contacts.
It follows the general workflow of people-search tools such as Apollo's People Search, but its design, name and
code are its own.

**All records in the demo are synthetic.** The people and companies are made up, company domains use the reserved
`.example` TLD, and phone numbers use the fictional 555-01xx range. Every record carries a data-quality label:
`demo`, `unverified`, `verified` or `enriched`.

## Run it

Needs Node 20+ and PostgreSQL 14+.

```bash
cp .env.example .env          # set DATABASE_URL and AUTH_SECRET
npm install
npm run db:push               # create tables
npm run db:seed               # 1,500 companies / 25,000 contacts (SEED_CONTACTS=100000 for more)
npm run dev                   # http://localhost:3000
```

Demo login: `demo@fieldline.example` / `demo1234`. You can also create a new workspace from the sign-in page.

## What's in it

- **People search** (`/people`): a keyword search across name, title, company, industry, keywords and location;
  31 filters in Person, Company and More groups; include and exclude conditions; searchable multi-select; filter
  chips; per-filter clear and clear all; and saved searches. Values inside one filter are OR'ed, and separate
  filters are AND'ed. Filtering, sorting and paging all run on the server.
- **Table**: 12 sortable columns (ascending or descending), sticky header plus sticky name and actions columns,
  drag-to-resize, show/hide columns (saved per workspace), loading skeletons, empty and error states, page size
  10/25/50/100, page jump. Query state lives in the URL (`?page=1&sortAscending=false&sortByField=…&f=…`).
- **Row actions**: view profile, save, add to list, copy details, open company, enrich.
- **Bulk actions**: select the page, select all (up to 10,000) with per-row deselection, then save, add to list,
  export CSV, enrich, remove from list, or unsave. Destructive and credit-using actions ask for confirmation.
  Enrichment runs on up to 200 contacts at a time.
- **Profile drawer**: contact info with email and phone status, LinkedIn (only when a provider supplies it),
  scores, intent, experience, company details, lists, related contacts, activity history, enrichment history,
  CRM stage and notes.
- **Other pages**: Home, Companies (search and sort), Lists (create, rename, delete, open in search), Enrichment
  (credits, providers, history), Analytics (real workspace counts), Settings (providers, CSV import, add a contact).
  Sequences and Tasks show an honest "not set up" state because they need a mailbox or sending provider.

## Architecture

```
prisma/schema.prisma     Organization, User, Company, Contact, SavedContact, List, ListMember,
                         SavedSearch, FilterConfiguration, ContactActivity, EnrichmentRecord
prisma/seed.ts           synthetic demo data generator
src/lib/filters.ts       filter definitions shared by the UI and the server
src/lib/search.ts        query → Prisma where/orderBy (AND across filters, OR within), zod validation
src/lib/providers/       DataProvider interface: demo, Apollo API, CSV, manual
src/lib/auth.ts          JWT session cookie (httpOnly), route wrapper with error handling
src/middleware.ts        protects every page and /api route except sign-in
src/app/api/**           search, filter options, save/unsave, lists, saved searches, export, enrich,
                         import, contacts, config, companies, analytics, providers
src/components/people/   filter panel, results table, profile drawer, dialogs, page controller
```

Stack: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Radix primitives (in the style of
shadcn/ui, written by hand rather than through its CLI), Prisma 6, PostgreSQL.

## Data providers

`src/lib/providers/types.ts` defines `DataProvider` with `enrich` and `searchPeople` capabilities. The UI only
offers what a configured provider supports. API keys are read on the server from `.env` and never reach the
browser.

- **Demo**: always on. Its "enrichment" fills fictional values on demo records only and never claims real verification.
- **Apollo API**: turns on when `APOLLO_API_KEY` is set. It uses the official REST endpoints
  (`people/match`, `mixed_people/api_search`), subject to your plan and Apollo's terms. **It hasn't been tested
  against the live API**, because no key was available while building. Check its responses before relying on it.
- **CSV upload / manual entry**: imported as `unverified`.

## Design notes and assumptions

The reference page needs a logged-in Apollo account, so it wasn't inspected. The layout follows the brief and
common patterns for data-dense prospecting tools. It doesn't copy Apollo's code, assets or exact visuals.
Where something couldn't be observed, the app uses a sensible equivalent: inline accordion filter editors,
"Is any of" and "Is none of" condition toggles, Total/Net new/Saved scope tabs, and select-all capped at 10,000.

## Known limits

- No facet counts on fixed-option filters (the searchable filters do show counts).
- Ranges such as years of experience and founded year use preset buckets, not free min/max inputs.
- The Apollo provider is untested (see above). Sequences and Tasks aren't implemented.
