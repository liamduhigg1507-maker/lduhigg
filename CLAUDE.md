# CLAUDE.md

Read this first. It's the running memory for Liam's website business, so a new
session doesn't have to start from zero. Update the "Status" and "Decisions"
sections whenever something changes.

## Who and what

- **Owner:** Liam Duhigg, sole trader, based in Sydney's south (NSW, Australia).
- **Business name:** L Duhigg (rebranded from "LX Website Design").
- **ABN:** 59753894010
- **Contact on the site:** liamduhigg@gmail.com · 0483 865 270
- **What it sells:** websites for local Sydney businesses that don't have one yet:
  cafés, restaurants, takeaway, bakeries, trades, salons, barbers, retail, clinics.
- **Offer:** a one-off fixed-price build (usually half up front, half at launch) plus
  an optional monthly fee for hosting and updates. Free first chat, quote before work starts.

## Second offer: AI receptionist (added 2026-12-07)

- Answers missed and after-hours calls, takes details, pencils jobs into the
  tradie's calendar. Plumbers first, then other tradies.
- **Price:** $290 every 4 weeks + $100 setup. Sutherland Shire. Sells by cold
  call. No past clients yet.
- **client-hunter skill:** from Max Johnson's free PDF guide (Liam uploaded it
  2026-12-07). Saved at `.claude/skills/client-hunter/SKILL.md`, so sessions on
  this repo load it. To use it in the Claude app too, zip that folder and upload
  it under Customize → Skills. "Lite mode" = play each role in one pass, no subagents.
- First hunt (2026-12-07, lite): top 3 = Jeremy Macpherson Plumbing (Caringbah),
  MPJ Plumbing Group (Sans Souci/Taren Point), Forrester & Johnson "FJ"
  (Taren Point). All three were advertising office/scheduler/receptionist roles
  on SEEK. SEEK blocks fetches (403), so the ad dates weren't verified.
  Killed: Xflow, Chrome Plumbing, Nisbet (couldn't verify), Priority Plus
  (already has a staffed office).
- Liam: not plumbers only, all trades. Wider hunt added Lippiatt Electrical
  (Kirrawee, ~13 reviews, hiring an admin, uses ServiceM8) and Endeavour Air
  Conditioning (Mortdale, est. 1988, hiring a coordinator at $80–85k; bigger, so a
  weaker fit). No pest/locksmith/roofing/garage-door hiring signals found.
- Sales practice app: **Call Cover Dojo** artifact
  (https://claude.ai/artifact/FTckUkkWCSE8jcSDzeJ8Hw), brand "Call Cover", HOOK
  call framework. Cue card -> say the line -> reveal. Lesson 10 "Researched
  calls" added 2026-12-07 for leads found hiring an admin/receptionist.
  **Cold Call Dojo** artifact (https://claude.ai/artifact/A6h45XiftErMGKvfLBmzHw):
  ElevenLabs voice prospects + scorecards + call sheet. Liam's main practice app.
  2026-12-07 added a "Live coach" box (type what the prospect said, get the next
  line) and a "Researched calls: they're hiring" script section.
  **Call Flow Chart** artifact (https://claude.ai/artifact/9xon5FhR9eCADKwniybo4d),
  source `call-flow.html` in the repo. Liam's real original lives on his laptop at
  ~/Desktop/Trading/callcover-sales/call-flow.html (not in this repo, never
  read). Look he wants: one big step card (blue border), then "WHAT DID DAVE SAY?
  CLICK IT" with big tap buttons, plus boxes for his goal / way now / story / how
  often / cost. The original also had a Call Dave button for an ElevenLabs bot
  and auto-fill from transcripts. Our version has the look, the buttons, the
  boxes, a Call Dave link (opens the ElevenLabs talk-to page in a new tab, same
  agent as the Cold Call Dojo) and auto-fill (added 2026-12-07): after tapping Call
  Dave it polls ElevenLabs every 20s, and when the call finishes it reads Dave's
  lines from the transcript (agents_get_conversation) and Claude fills the five
  boxes. Also a manual "Fill the boxes from my last call" button. Needs the page
  opened in Claude with the ElevenLabs connector; capabilities mcp + sample are
  declared on the artifact (declare_capabilities, after publishing).

- Phone numbers (2026-12-07): only Endeavour Air Conditioning, Mortdale, 02 9585 9955
  (directory + press release, unconfirmed on their own site) was findable. The others
  hide numbers behind click-to-reveal; Liam gets them from the Google Maps listing.
  Plan: calls Tue-Thu 6:45-7:30am and 3:30-5pm, confirm booked meetings by text
  within 5 minutes, calendar event with his boxes pasted in, reminder the day before.
  Demo receptionist (found 2026-12-07, already built, not new): ElevenLabs agent
  **"Call Cover Demo (CCnew voice)"**, agent_6101m8rg4gqwe0ctqd70k0jb8n4q, persona Dan
  (Aussie, Example Plumbing, save_job tool that texts the plumber and pencils the
  calendar, says it's an AI if asked). Try it: https://elevenlabs.io/app/talk-to?agent_id=agent_6101m8rg4gqwe0ctqd70k0jb8n4q
  Other demos in the workspace: Davo (Jack voice), Cronulla Surf x2, Coastline Plumbing.
  Remaining gap: no real phone number yet (workspace has 0 numbers). Needs a Twilio
  AU number imported into ElevenLabs, or share the talk-to link.
- **Mock call lessons (2026-12-07, 63 min with Devin from sales college, via Fathom
  transcript Liam pasted):** Call 1 was salesy ("Hi I'm Liam from Call Cover...")
  and he got lost in the app. Call 3 was a big improvement. Fixes to apply:
  (1) Opener: "Is this [business]? Am I speaking with the owner?" then "Are you
  taking on more customers or at capacity?" THEN admit it's a cold call and ask
  permission. (2) Discovery before pitch: how do you handle calls when busy, is it
  you or someone else, how many missed a day/week, average job worth, do you lose
  jobs. (3) Say their numbers back as a fact (no "do you want to fix that?"), then
  one short question. (4) Never volunteer price on a cold call; "the first call is
  free, depends what you need". Only give "from $290" if they push twice, then stop
  talking. (5) Budget / bad past AI experience: clarify what went wrong, isolate the
  real worry, "if I could show you X without Y, open to 15 min?". (6) Book an exact
  day + time + email and repeat it back ("later this week" is not a booking).
  (7) Not owner on a landline: ask who handles bookings and when to call back.
  (8) Talk less than them; every card ends in a question. Use the app to learn the
  script, the flow chart on the call. Say dollars, not pounds (Devin is UK).
  Caution: "law of averages" (next call is due to book) is not true, every call is
  independent. Keep the "free" framing honest: the call is free, not the service.
  Slip to fix: "60 grand a month" should be "a year".
  Call Flow Chart rebuilt 2026-12-07 on Devin's Obsidian canvas (Cold_calling_script_2.canvas,
  Worcester/UK version): main path owner -> capacity -> permission -> why -> busy -> who -> count
  -> job value -> lost jobs -> say back -> worth a look -> exact time -> email, plus 12 objection
  cards in a "they said something else" bar (busy, not interested, got someone, price, budget,
  bad experience 3 steps, AI, too busy, email, experience, partner).
  2026-12-08: discovery switched to AFTER-HOURS first ("What happens when someone rings you after
  hours or on a weekend?", then who picks up, ideal outcome, calls missed a week, job value,
  say it back as a fact), daytime missed calls as a bonus. Applied to the canvas
  (Cold_calling_script_Call_Cover.canvas, emailed to Liam) and the Call Flow Chart. Practice
  scores so far: Friendly Dave 70/35/25/85/90, Gatekeeper Jess 56/65. Recurring slips: wrong
  trade in the pitch, email read-back, going silent after a question. Practice agents tagged
  cold-call-practice in ElevenLabs.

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

- Liam likes design inspiration from Instagram (e.g. @buildingwiththane). Tools
  it pointed to: **21st.dev** (component library, free to browse), **SiteReel.ai**
  (website prompts, "Copy prompt" and paste into chat). Manus.im is paid and
  isn't needed because Claude Code already covers tasks, skills, plugins, schedules, and projects.
- Suggested design plugins to install: `frontend-design` (Anthropic), Website
  Design (UXKIN), audit-suite. Check with ListPlugins whether they're installed.
- Suggested starting price range (not yet confirmed by Liam): about $800–1,500
  per build, $30–60/month hosting and updates.
