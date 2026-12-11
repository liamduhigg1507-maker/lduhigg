# CLAUDE.md

Read this first. It's the running memory for Liam's business, so a new
session doesn't have to start from zero. Update the "Status" and "Decisions"
sections whenever something changes.

> **Pivot (2026-12-11):** Liam is NOT doing websites any more. The business now
> sells **AI receptionists** (voice agents that answer calls and take bookings for
> local businesses). Anything below about websites is old context, kept for
> reference only. See "Decisions" and "Status".

## Who and what

- **Owner:** Liam Duhigg, sole trader, based in Sydney's south (NSW, Australia).
- **Business name:** L Duhigg (rebranded from "LX Website Design").
- **ABN:** 59753894010
- **Contact on the site:** liamduhigg@gmail.com · 0483 865 270
- **What it sells (current):** AI receptionists for local Sydney businesses that miss
  calls: trades, salons, barbers, clinics, cafés, restaurants. Pricing and package
  not decided yet.
- **Old offer (dropped):** websites, one-off fixed-price build plus optional monthly
  hosting fee.

## How Liam works

- Usually on his phone (iOS app), sometimes on a laptop. Messages are short. Ask
  at most one clear question, and otherwise just get on with it.
- Writes in plain Australian English. Site copy uses en-AU spelling.
- Cloud sessions have no memory between chats. This file is the memory.
- Cloud network: the Default environment was switched to **unrestricted** on
  2026-11-07, so Instagram and 21st.dev are reachable. Instagram reels still often
  hit a login wall, so ask for screenshots or the caption when a fetch fails.
- Connectors that worked on 2026-11-07: GitHub, Stripe, Gmail, Google Calendar,
  Google Drive, Shopify. Canva, HubSpot, Notion, Wix, Square, etc. failed with a
  network error before the network change; check again in a new session.
- No laptop folders shared via Remote Control yet.

## The repo

- `index.html`: the L Duhigg one-page site. Single file, no build step.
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

Old website business (dropped, kept for reference):
- [x] One-page business site built and merged to `main`
- [ ] Site live online (GitHub Pages: Settings → Pages → deploy from `main`)
- [ ] Domain bought (e.g. lduhigg.com.au; .com.au needs the ABN)
- [ ] Google Business Profile for L Duhigg ("Website designer")
- [ ] Real prices on the site ("starting from")
- [ ] 2–3 demo sites for made-up businesses (café, tradie, barber) to show prospects
- [ ] Contact form on the site
- [ ] Stripe payment link for deposits
- [ ] Prospect list of local businesses with no website + walk-in pitch

## Decisions and ideas so far

- 2026-12-11: Liam dropped websites and is selling AI receptionists instead. He asked
  whether to learn coding: advice given was no deep coding needed; learn prompt and
  call-flow design, test calls, AU phone setup, calendar/booking links (no-code
  or webhooks), and privacy rules. Platform options: ElevenLabs (connected), Vapi, Retell.

Older website-era notes:
- Liam likes design inspiration from Instagram (e.g. @buildingwiththane). Tools
  it pointed to: **21st.dev** (component library, free to browse), **SiteReel.ai**
  (website prompts, "Copy prompt" and paste into chat). Manus.im is paid and
  isn't needed because Claude Code already covers tasks, skills, plugins, schedules, and projects.
- Suggested design plugins to install: `frontend-design` (Anthropic), Website
  Design (UXKIN), audit-suite. Check with ListPlugins whether they're installed.
- Suggested starting price range (not yet confirmed by Liam): about $800–1,500
  per build, $30–60/month hosting and updates.
