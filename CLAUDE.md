# CLAUDE.md

Read this first. It's the running memory for Liam's business, so a new session
doesn't have to start from zero. Update the "Status" and "Decisions" sections
whenever something changes.

## Who and what

- **Owner:** Liam Duhigg, sole trader, based in Sydney's south (NSW, Australia).
- **Business name:** L Duhigg
- **ABN:** 59753894010
- **Contact:** liamduhigg@gmail.com · 0483 865 270
- **What it sells:** AI systems for trades businesses (not websites). Per the
  "Mute tab" session (session_019HFtFZX99hnsHjbuAmjf8Q, 2026-12-15):
  - Quote follow-ups: $500 setup + $200/month. This is the lead offer.
  - Quoting agent: $2,500 setup + $400/month.
- **Who it targets:** owner-run trades with big, slow quotes ($3k–$50k) that go
  quiet and need chasing. Best-fit niches, in order: bathroom/kitchen renovators,
  landscapers and landscape designers, pool builders, fencing/decking/pergola
  builders, concreters/pavers. Skip plumbers, electricians and HVAC (ServiceM8 and
  Sophiie AI already target them). Area: the Sutherland Shire / Sydney south.
- **Competitors:** Sophiie AI (from $99/month) and ServiceM8 (from $29/month,
  AI quoting included). Liam is dearer, so he wins on "done for you", not price.
- **Calling:** Jensen and Axel dial the leads, tracked in "Call Tracker v2".
  Their emails aren't recorded here yet. Don't share lead lists by open link.

## How Liam works

- Usually on his phone (iOS app), sometimes on a laptop. Messages are short. Ask
  at most one clear question, and otherwise just get on with it.
- Writes in plain Australian English.
- Cloud sessions have no memory between chats. This file is the memory.
- Never assume what he sells or who to target. Check this file or the session above.
- Cloud network: the Default environment was switched to **unrestricted** on
  2026-11-07. Instagram reels often hit a login wall, so ask for screenshots or
  the caption when a fetch fails.
- Connectors seen working: GitHub, Stripe, Gmail, Google Calendar, Google Drive,
  Shopify, Apollo.io. The Apollo account is on the Free plan (200 credits, no
  natural-language search), so Apollo can't build lead lists yet.
- No laptop folders shared via Remote Control yet.

## The repo

- `index.html`: an old one-page site for the business (written for a website
  offer that no longer applies). Single file, no build step.
- `prospector/`: **Fieldline**, a B2B people-search / prospecting app (Next.js 15 +
  Prisma + Postgres), built 2026-12-15 with synthetic demo data only. See
  `prospector/README.md`. Demo login demo@fieldline.example / demo1234. The
  Apollo provider is wired in but untested (needs APOLLO_API_KEY).
- `leads/`: lead CSVs scraped from the public In The Suburbs directory. Names,
  addresses and phone numbers come from the directory and are unchecked.
- `tracker/`: the call tracker page (tickbox per lead, built from the leads CSV by `build.py`). Published as a private artifact: https://claude.ai/artifact/BwNmwkoSve9rWSYZAGkX6q (ticks save to the artifact's database).
- `.claude/skills/reverse-engineer-anything/`: the REA skill (MIT). Instructions
  only; its tools need the `rea-agents` MCP server, which isn't set up.
- Work goes on a `claude/...` branch, then gets merged to `main`.

## Status (update this)

- [x] Fieldline prospecting app built on branch `claude/inspiring-galileo-8ee0rs` (not merged yet)
- [ ] Lead list for the target niches (renovators, landscapers, pool, fencing, concreters)
- [ ] Get Jensen's and Axel's emails, then send them the list in Call Tracker v2 format
- [ ] Apollo paid plan, only if Liam wants Apollo searches

## Decisions and ideas so far

- Don't pitch the quoting agent first; lead with quote follow-ups.
- Earlier in this session the leads were wrongly built as "businesses with no
  website" because of an outdated version of this file. Those are not the target.
