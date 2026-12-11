# CLAUDE.md

Read this first. It's the running memory for Liam's business, so a new
session doesn't have to start from zero. Update the "Status" and "Decisions"
sections whenever something changes.

> **Business (since 2026-12-11):** L Duhigg sells **AI receptionists** (voice agents
> that answer calls and take bookings for local businesses). Liam does NOT do
> websites. Don't suggest or build website work.

## Who and what

- **Owner:** Liam Duhigg, sole trader, based in Sydney's south (NSW, Australia).
- **Business name:** L Duhigg
- **ABN:** 59753894010
- **Contact on the site:** liamduhigg@gmail.com · 0483 865 270
- **What it sells (current):** AI receptionists for local Sydney businesses that miss
  calls: trades, salons, barbers, clinics, cafés, restaurants. Pricing and package
  not decided yet.

## How Liam works

- Usually on his phone (iOS app), sometimes on a laptop. Messages are short. Ask
  at most one clear question, and otherwise just get on with it.
- Writes in plain Australian English. Copy uses en-AU spelling.
- Is learning to code. Wants to be walked through changes step by step and do the
  writing himself where he asks. Currently doing this on `index.html`, section by
  section (done: nothing yet; next: the `<head>` title and description).
- Cloud sessions have no memory between chats. This file is the memory.
- Cloud network: the Default environment was switched to **unrestricted** on
  2026-11-07, so Instagram and 21st.dev are reachable. Instagram reels still often
  hit a login wall, so ask for screenshots or the caption when a fetch fails.
- Connectors that worked on 2026-11-07: GitHub, Stripe, Gmail, Google Calendar,
  Google Drive, Shopify. Canva, HubSpot, Notion, Wix, Square, etc. failed with a
  network error before the network change; check again in a new session.
- No laptop folders shared via Remote Control yet.

## The repo

- `index.html`: the L Duhigg one-page site. All website-selling copy was wiped on
  2026-12-11; every blank is a `[PLACEHOLDER]` in capitals that Liam is filling in
  himself, section by section. Single file, no build step.
  Fonts: Bricolage Grotesque (display) + Figtree (body). Colours: harbour teal
  `#0d5c63`, sun yellow `#f2b84b`, paper `#f4f6f5`. Has a dark mode.
- Work goes on a `claude/...` branch, then gets merged to `main`.

## Status (update this)

AI receptionist business (current):
- [ ] Decide package and pricing (setup fee + monthly)
- [x] Build a demo voice agent: "Demo – Southside Plumbing receptionist" (made-up
  plumber, voice Isla, agent_id `agent_8601m9kn1k0sebdtb8dm565cbs67`). 3 tests pass
  (no price quoting, gas-smell urgency, admits it's AI). Not yet on a phone number,
  no calendar or booking connected, only takes details for a callback.
- [ ] Make demos for other trades (barber, salon, café) once Liam has tried the plumber
- [ ] Phone number and call-forwarding setup for Australia
- [ ] Booking connection (Google Calendar is connected)
- [ ] Privacy and call-recording answer for clients (Australian law)
- [ ] Update the L Duhigg site to sell AI receptionists
- [ ] Prospect list of local businesses that miss calls + pitch
- [ ] Site live online (GitHub Pages: Settings → Pages → deploy from `main`)
- [ ] Domain (e.g. lduhigg.com.au; .com.au needs the ABN)
- [ ] Google Business Profile for L Duhigg (AI receptionist service)
- [ ] Stripe payment link for deposits

## Decisions and ideas so far

- 2026-12-11: Liam sells AI receptionists only. Advice given on learning: no deep
  coding needed; learn prompt and call-flow design, test calls, AU phone setup,
  calendar/booking links (no-code or webhooks), and privacy rules. Platform options:
  ElevenLabs (connected), Vapi, Retell.
- Liam likes design inspiration from Instagram (e.g. @buildingwiththane).
- No prices decided yet for the receptionist service.
