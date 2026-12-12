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

## Cold calling kit (artifacts on Liam's claude.ai account)

- **Dave** (practice prospect, Dave's Plumbing, ElevenLabs voice agent):
  https://elevenlabs.io/app/talk-to?agent_id=agent_0801m8b6bax3e6rb9m54m3p9p79v
- **Dave (hiring) practice caller** (made 2026-12-11, medium difficulty: Dave Kowalski is advertising for an office admin, misses ~6 calls a week, jobs ~$450):
  https://elevenlabs.io/app/talk-to?agent_id=agent_7301m9hjh908f41ttjaa7a2seam6
- **Call Flow Chart** (step-by-step script + objection answers): https://claude.ai/artifact/9xon5FhR9eCADKwniybo4d
- **Cold Call Dojo** (Dave + 3 other practice callers, objection cheat sheet, scoring): https://claude.ai/artifact/A6h45XiftErMGKvfLBmzHw
- **Sydney No-Website Leads** (map of ~14.9k OSM leads, ~210 with mobiles, only 3 in the Shire):
  https://claude.ai/artifact/U2v6GmtwjJUYVCHW5qTD1T
- The calling script pitches **Call Cover**, an AI receptionist for Shire tradies (missed after-hours calls).
- "They're hiring" leads (Shire trades advertising admin/scheduler roles, from the earlier
  multi-agent search; use the flow chart's "They're hiring" opener): Lippiatt Electrical (Kirrawee),
  Jeremy Macpherson Plumbing (Caringbah, 02 9524 6656, open 7–4 weekdays but advertises 24/7), MPJ Plumbing Group (Sans Souci), Forrester & Johnson
  (Taren Point, maybe "FJ Plumbing"), Endeavour Air Conditioning (Mortdale, 02 9585 9955, sales@endeavouraircon.com.au: on 2026-12-09 said "email us, call back in 2 months", so email drafted in Gmail and call back ~9 Feb 2027).
  Only Endeavour's number was found online; get the rest from Google Maps.
- 2026-12-09: gave Liam a 20-number call list (south Sydney mobiles from the leads map).
- 2026-12-09: non-plumber Shire tradie list (from web search, unverified): Voltman Electrical 0498 952 002,
  Skyco Trades 02 9060 0250, Farran-Heit Air-Con 0424 327 726, Robert Mann Air Con 02 9542 2284 (2026-12-09: asked for an email with capabilities, price and what we need; drafted in Gmail to info@robertmahn.com.au, address unverified),
  Mark Air 02 9543 2629, SJ Air 0426 237 611, Alpha & Omega Air 1300 156 466, Copes Pest 0400 739 462,
  AB1 Termite & Pest 0481 194 619, Preddeys Locksmiths 02 9525 4644, TQN Locksmith 0477 567 567,
  Shire Roofing 02 9538 7456, Storm Roofing 0426 576 291, Sutherland Shire Lawn & Garden 0411 706 814,
  Sutherland Shire Landscapes 0401 643 022, Island Landscapes 0415 587 590, Garden Crew 0466 656 786,
  Bargwanna & Sons (mechanic, Como) 02 9528 9840, G.T. Body Repairs 02 9502 1609, CGF Security & Electrical 1300 243 732.

- **Shire tradies hiring (built 2026-12-11)**: Indeed, SEEK and CareerOne block automated fetches (403), so this comes from Jora
  pages and search snippets. Ages are as shown on Jora on 2026-12-11; confirm still open before ringing. Use the "They're hiring" opener.
  Best leads: Xflow Plumbing Services (Kirrawee, Office Administrator, 28d), Greene Fire (Taren Point, Service Coordinator part time, 1d),
  Skyco Trades (Kirrawee, office admin, 02 9060 0250, already in tracker), Lippiatt Electrical (Kirrawee, Administrator, Indeed),
  ARA Building Services (Kingsgrove, Service Coordinator, 23d), Miranda Auto Body (Caringbah, part-time office admin).
  Maybe trades (industry not stated): Lead Group (Sutherland, 21d, Simpro), Workforce Extensions (Menai), Enware Australia (Caringbah, metering coordinator).
  Outside the Shire: Compact Home Lifts (Rosebery), Search And Gro (Revesby). Phone numbers still need Google Maps except those noted.

- **Receptionist-hiring leads, wider (2026-12-11, from SEEK/Jora search snippets; Indeed not reachable, dates unverified)**:
  Trades: HVAC business in Carlton (receptionist/administrator, near Hurstville), Planet Plumbing Group (Campsie, service coordinator/admin, parental leave cover),
  Waterworks Group (Kingsgrove, plumbing office administrator), Plumber & Electrician To The Rescue (St Peters, admin/customer service coordinator),
  Plumber Select (Homebush, casual receptionist). Non-trade but local (receptionist-heavy, weaker fit): Watkins Tapsell Solicitors (Kirrawee),
  Prime Lawyers (Sutherland), Caringbah showroom business, medical/dental/physio practices in Miranda and Caringbah.
  Numbers still need Google Maps.

- **Receptionist-hiring call order (2026-12-11)**: numbers found: Skyco Trades 02 9060 0250, Planet Plumbing Group (Campsie) 1300 955 083 (ZoomInfo, unverified),
  Plumber To The Rescue (St Peters) 1300 360 335 (Cylex, unverified; Electrician To The Rescue is next door, number unclear), Jeremy Macpherson Plumbing 02 9524 6656,
  ARA Group (parent of ARA Building Services) 1300 233 305. No number found for Xflow Plumbing, Greene Fire, Waterworks Group, Lippiatt, MPJ: use Google Maps.
  Sydney-wide tradie numbers (OSM, unverified): All Hours Plumbing Aus 0425 008 874, Plumbing Paramedics 0430 054 007, Robert & Sons Electrical 02 9158 9934,
  Powertech Electrical 0420 433 040, Epic Air 02 9898 9779, New Wave Air 02 4627 4436, Oxley HVACR 02 8378 4244, Lawson Air 02 9188 6877, Balmain ABC Air 0434 506 979,
  Hunt Heating 02 7209 6235, AYM Pest 0450 502 222, B2B Pest 0450 221 393, DJE Building 02 9740 4322, Horizon Built 02 9388 1050, J&E Kogan Painting 02 8072 4149,
  Easy Cut Painting 0416 283 735, McMinn Cabinet Making 02 9949 9254.

- **Team (2026-12-11)**: Liam wants to stop cold calling himself. Jensen = business partner / potential cofounder (sales talk, on camera, personal brand; equity not agreed, suggested 15-25% vesting after a paid trial, needs a Pty Ltd first). Axel = mate doing cold calls, **decided 2026-12-11: $100 per held meeting** (meeting must actually happen, confirmed by Jensen or Liam). Liam's role: product, delivery, leads, scripts, training, tracker.

- **n8n is gone (found 2026-12-11)**: the n8n Cloud trial ended ("No instance here", asks to upgrade). Everything the Shire Receptionist
  Switchboard (https://claude.ai/artifact/H4N9PsfrWucuwThippjMYq, a map only, it runs nothing) shows on n8n has stopped: lead search,
  email finder, cold emails + follow-ups from shiretradereceptionist@gmail.com, reply watcher/Telegram, the sign-up form + agreement.
  Still working: website shirereceptionist.pages.dev (Cloudflare), demo agent agent_9901m7bexny9fbj85ywk7efk8tf4, Meta reels.
  Done 2026-12-12: public page "Start now" buttons now jump to the email section (#start) instead of the dead form.
  Scheduled task "Call Cover reply check" (trig_01He5YZvbhGkZe23pzbKJj3t, weekdays 7:37/12:37/4:37pm Sydney, push on) checks main Gmail
  for forwarded replies; it was created WITHOUT connectors, so Liam must add Gmail at https://claude.ai/code/routines/trig_01He5YZvbhGkZe23pzbKJj3t,
  and set shiretradereceptionist@gmail.com to forward to his main Gmail. Replacement sign-up = Google Form + Stripe $100 payment link
  (steps + agreement in "Call Cover - Sign-up Form and Agreement.md"); when Liam sends the form link, point the buttons at it.
  Note: artifact db can't take sign-ups from the public (only signed-in claude.ai users can write).

- **Sign-up forms (built 2026-12-12)**: Liam ran Apps Script (files `Call Cover - Form Script.gs` and `Call Cover - After-Hours Form Script.gs`) to make two Google Forms, email alerts on for both.
  Call Cover sign-up (main): https://docs.google.com/forms/d/e/1FAIpQLSfbxZHD_bE85xtnMnuyCDS1X7awBHfWCMleWU2mDVlisv7PjA/viewform (edit id 1oCpZHrZnaHXytMvmq79tkQFbkTjc-c_7fHC9ROr8w1w).
  After-hours AI receptionist sign-up: https://docs.google.com/forms/d/e/1FAIpQLSdLB5d-7U1gmxc6AnwRwRrZtc0shJPrN9t6-SbAFCRN9PWmBw/viewform (edit id 1yWvVGSZ-04VjFc3MvOzg4NKw9y7MZSHy7DCbg0CFymw). Same $100 + $290 terms, not yet on the public page.
  Public page "Start now" buttons now open the Call Cover form (page version 1797040587-108c); setup preview reordered to agreement, business, deposit.
  Stripe $100 deposit link made 2026-12-12 (live, no test_ prefix): https://buy.stripe.com/fZufZj7HL4OC7xQ6498IU08 . Call Cover form tested end to end 2026-12-12 (submit, then Stripe link in the confirmation message; deposit page deleted). After-hours form done and tested the same way (2026-12-12). Both forms live: submit, then Stripe link in the confirmation message. Google Forms preview mode greys out Submit, so test with the real link; forwarding from shiretradereceptionist@gmail.com needs confirming (confirmation email in main Gmail) and Gmail added to the reply-check task.

- **Call tracker** (Google Sheet in Liam's Drive, made 2026-12-09, ~45 leads prefilled, stats at the top):
  https://docs.google.com/spreadsheets/d/1Vv3zznTUjKjTaa5ZCuRcx1AB3_VZ3aViRch_kf4DCIg/edit
  (OUTDATED: use v2, https://docs.google.com/spreadsheets/d/1Tq-874dTfh2cJDrmYyUJLCcoNMzyI1yvvaRfNP-4m4g/edit ,
  made 2026-12-11 with the first calls logged; the Drive connector can create sheets but not edit cells, so each update means a new version.)
  Plan: make ~100 calls himself, then work out calls per meeting before hiring a caller
  (suggested pay when he does: ~$34/hr casual + $50 per held meeting; check award and contractor status).

- 2026-12-11 call log: Shire Roofing called (outcome not recorded). Sutherland Shire Lawn & Garden: said no, unhappy, wouldn't
  let Liam pitch (do not call again). Sutherland Shire Landscapes and Island Landscapes: no answer, retry Mon 14 Dec early or after 3:30pm.
  Lesson: gardeners/landscapers are on jobs mid-day, so call 6:30-7:30am, lunch or after 3:30pm. New opener in the Call Flow Chart
  says "it's a cold call, is now a bad time?" up front, then offers to ring back.

- 2026-12-11 (later): Skyco Trades spoke to someone, owner is in Bali (ask when he's back, ring back then; they may have called before, no record). Xflow Plumbing: no answer, retry at a different time. Calling Jeremy Macpherson Plumbing next. Tracker v2 not updated (needs a new version).

- 2026-12-12 call log: Jeremy Macpherson Plumbing said no. Planet Plumbing Group (Campsie) went to an IVR ("press 1/2") then voicemail, no owner reached. Liam found he rarely got past the first sentence, so the opener needs to be shorter ("quick one, who looks after your phones when the guys are on jobs?").
- 2026-12-12: forwarding from shiretradereceptionist@gmail.com to main Gmail now works (confirmed address, plus a filter forwarding everything to that address). Liam asked me NOT to send anything to Axel or Jensen yet (Axel Starter Pack stays with Liam).

- 2026-12-12 check: the Robert Mann $290 correction was already SENT on 2026-12-09 (reply in the same Gmail thread to info@robertmann.com.au), so nothing to send. The only draft left in Gmail is the Endeavour Air Conditioning email (sales@endeavouraircon.com.au), not sent yet.

- **/watch skill** (github.com/bradautomates/claude-video, reviewed 2026-12-11, MIT): lets Claude watch videos by URL.
  Installed only in that cloud container (it resets), so to reinstall: shallow-clone the repo, copy `skills/watch` to
  `~/.claude/skills/watch`, `pip install yt-dlp`. Instagram reels worked without login. No speech-to-text is set up, so it
  sees frames and on-screen text only; a free Gemini key (aistudio.google.com/apikey) would let it hear audio too.
- 2026-12-11 reel from @angelotturri, "3 unsaturated ways to get clients for your AI Agency": 1) Indeed method
  (businesses hiring for admin roles; same idea as the "They're hiring" opener), 2) agency partnerships, 3) Facebook groups.

## Decisions and ideas so far

- Liam likes design inspiration from Instagram (e.g. @buildingwiththane). Tools
  it pointed to: **21st.dev** (component library, free to browse), **SiteReel.ai**
  (website prompts, "Copy prompt" and paste into chat). Manus.im is paid and
  isn't needed because Claude Code already covers tasks, skills, plugins, schedules, and projects.
- Suggested design plugins to install: `frontend-design` (Anthropic), Website
  Design (UXKIN), audit-suite. Check with ListPlugins whether they're installed.
- Suggested starting price range (not yet confirmed by Liam): about $800–1,500
  per build, $30–60/month hosting and updates.
- Call Cover price: Liam decided on 2026-12-09 it is **$100 setup + $290 every four weeks** (no lock-in, 14 days notice, no GST).
  The Robert Mann email (sent to info@robertmann.com.au) went out saying $450/month, so a correction reply was drafted in Gmail.
  The public page (Shire Receptionist Co, https://claude.ai/artifact/DtUPQ38tB5TN8YQaEP1Mch) was updated to $290 every four weeks on
  2026-12-09 (minutes allowance removed, calculator uses ~$314/month). Sign-up forms and agreement now say $100 + $290 (checked 2026-12-12).

- **Short opener (2026-12-12)**: cold = "Hi, it's Liam from the Shire, quick one. Who looks after your phones when the guys are on jobs?" Hiring = "...I saw you're hiring for [role]. Who's covering the phones until then?" Whatever they answer goes straight to the after-hours question. Updated in the Call Script .md, the Call Flow Chart artifact and the canvas.
