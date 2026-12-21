# CLAUDE.md

Read this first. It's the running memory for Liam's website business, so a new
session doesn't have to start from zero. Update the "Status" and "Decisions"
sections whenever something changes.

## Standing rule

- Liam dropped the *website-design business* for good. Don't pitch websites to
  clients or plan a web-design business. (Exception, 2026-12-16: the one-page
  `index.html` is now L Duhigg's own page for the AI agency, and Liam asked for it.)

## Who and what

- **Owner:** Liam Duhigg, sole trader, based in Sydney's south (NSW, Australia).
- **Business name:** L Duhigg (rebranded from "LX Website Design").
- **ABN:** 59753894010
- **Contact on the site:** liamduhigg@gmail.com · 0483 865 270
- **IMPORTANT (corrected by Liam 2026-12-12): Liam sells AI automations, NOT
  websites.** The website notes below are older; don't pitch websites.
- **AI offer (from @zackkirk_ reel "3 AI Agents", Liam's model):** start with a paid
  AI audit, then sell internal systems: (1) quoting agent, (2) staff knowledge base /
  "centralised system". Lead with internal AI, not an AI receptionist; upsell
  customer-facing AI later. Zack's US prices: $10–20k build + $1–2k/month.
  Suggested AU starting prices (not confirmed): audit $500–1,500, build $3–8k,
  $300–1,000/month.
- **Call Cover** (Liam's live product): AI receptionist for trades. Answers missed
  calls 24/7, books into Google Calendar, takes messages, puts urgent calls through.
  **$100 setup + $290 every four weeks, no lock-in, 14 days notice, no GST.** Demo
  artifact: claude.ai/artifact/DtUPQ38tB5TN8YQaEP1Mch. Drive has "Call Cover - Call
  Tracker v2" (the tracker to use, ~45 Shire leads), sign-up Google Forms, Stripe
  steps (emailed 2026-12-11). Two ElevenLabs "Dave" practice agents for callers.
- **Plan (2026-12-12):** lead with Call Cover (easy yes), upsell an AI audit then
  quoting agent / knowledge base to happy clients or owners who say quoting/admin
  is the pain.
- **DECISION 2026-12-12: no AI receptionist focus.** Sell quotes only: quote
  follow-ups first, quoting agent as the upsell. Call Cover is parked.
- **Jensen is Liam's CO-FOUNDER (Liam, 2026-12-12), not a contractor: no per-meeting
  pay. Split/ownership still to be agreed in writing.**
- **Roles (latest, 2026-12-12): Jensen cold-calls and books; Axel runs the 15-min
  meetings and closes.** Drive packs with worked example call/meeting: "Jensen's
  pack: cold calls (quote follow-ups)" (pay suggested $100/held meeting, unconfirmed)
  and "Axel's pack: running meetings (quote follow-ups)" (pay blank). Quote
  follow-up price still blank in both. All earlier packs renamed "OLD - ...".
- **Client sign-up form (2026-12-12):** `ai-demos/quote-followup/SignupForm.gs`
  builds "Quote follow-ups: sign-up" Google Form + responses sheet + email alert.
  **Run successfully 2026-12-12**: form "Quote follow-ups: sign-up" + sheet "Quote
  follow-ups: sign-ups (responses)" exist in Liam's Drive; links emailed to him.
  Form's agreement says **$500 setup + $200 a month, month to month, 14 days
  notice** (Liam typed these; I'd suggested $300 + $149). Axel sends the form link
  after a yes.
- **Quoting agent BUILT 2026-12-12:** `ai-demos/quote-followup/QuotingAgent.gs`, same
  Apps Script project as Code.gs. Phone form "New quote request" -> Claude (claude-opus-5-5,
  structured JSON, items limited to the client's "Price list" tab) -> totals/GST/deposit
  worked out in the script -> Google Doc quote + Quotes row Status "Draft" + email to tradie
  -> tradie sets Status "Approved" -> PDF emailed to customer, Status "Open", follow-ups
  chase it. Needs ANTHROPIC_API_KEY in Script Properties; run setupQuotingAgent once.
  Mock-tested only (no live API call yet). Demo sheet "DEMO - Kestrel Plumbing quoting agent"
  1qZbjyAVrwJDTB--vPNMlsIfSmcDbe3-IBHwLokV0deE made 2026-12-12; set-up steps + both scripts
  emailed to Liam (he still has to get an API key, paste scripts, run setupQuotingAgent). **Quoting agent price (Liam, 2026-12-12): $2,500 setup + $400/month, follow-ups
  included, month to month, 14 days notice.** Sign-up form script:
  `ai-demos/quote-followup/QuotingSignupForm.gs` (run createQuotingSignupForm; emailed to Liam).
- **2026-12-15: no-show step added.** New docs (old renamed OLD): "Axel's pack ... v2 - with no-show steps" 1sFe90UUwPgCaRxa2YklNXlsls2uyYTYe1wMoAzWYF_U and "Sales kit: START HERE v2" 1IzGLmyRgvaNVlNckgrDSQ3JJ-m3C_bjiFzpP4_WvUhU (both view-by-link). Liam already emailed Jensen/Axel the earlier links, so they need these two new links.
- **Style (Liam, 2026-12-16): reply in SHORT sentences. Liam listens by voice and long answers are painful.**
- **Niche + leads (2026-12-16):** target bathroom/kitchen renovators then landscapers in the Shire (plumbers/electricians crowded by ServiceM8/Sophiie). Apollo connected but Free plan blocks searching (paid ~US$49-65/mo). **Lead list v3 (2026-12-16, Sydney-wide, anywhere in Sydney is fine):** Drive sheet 1xFdTl_Ho9g-rRVVVUXaFZpOhBdt9bzjrT5WDHxkVO04 (78 businesses, 56 with phones from Houzz/directories, all need confirming on the call; has Region column; private, share with Jensen/Axel by email once Liam has their addresses). v2 (1SPzZ...) and v1 renamed OLD. **Jensen has his own call script, so don't build a renovator script.** Name ideas (Toolwise, Benchly, Shireforge, Quietworks) parked; nothing checked on ASIC.
- **2026-12-17: quoting agent LIVE in Liam's demo sheet (Gemini) and tested end to end; a real draft quote ($363) arrived. Added "Approve and send" button in the draft email (web app: doGet confirm page -> approveQuote(token), one-time tokens in Script Properties). Needs Deploy > New deployment > Web app, Execute as Me, Anyone, AND Script property WEBAPP_URL = the deployment URL (getService().getUrl() gave a 404 link in Liam's project). Mock-tested; emailed to Liam.** Gemini API confirmed working live 2026-12-16.
- **2026-12-18: Approve-and-send button WORKS live (Liam tapped it; WEBAPP_URL property set). Example price lists made (made-up prices, for demos; real clients use their own): renovator 1yKh4WwDvy2PYlOjeCWWWS-mcU2n7uCFq4q5a3cOnWnw, landscaper 1ikYzsxz3xHw8uZ6ZTrT9ThqaaeNftVFX_NQrETnMe_Q. Same script for every niche; only Price list + Quote settings tabs change.**
- **2026-12-18: Stopping the copy-paste (clasp).** On Liam's Mac, folder ~/Documents/quoting agent has Google's clasp installed (npm, local) and he is signed in as liamduhigg@gmail.com. The Apps Script API is on. **Script ID of the demo sheet (got from Liam 2026-12-18): 16V_NIaL9gCYK38KDNwlFrYKJ65F6cxBRLUT_oiAdo6GeUMrmopsTqd_r.** NEXT, in a fresh chat with the Mac attached: `clasp clone <id>`, copy in QuotingAgent.gs, `clasp push`, `clasp deploy -i <deploymentId>`. Attaching the Mac (request_computer_folder, needs confirm_repository_trust) made this chat lose the voice-call button, so do it in a fresh chat and expect that. Latest quoting agent script is v4 (open?id= link fix); Liam may not have pasted it yet, so check.
- **2026-12-18 clasp DONE:** `clasp clone` into ~/Documents/quoting agent/demo-sheet, then `clasp push -f` and `clasp deploy -i AKfycbysqH4YNEK_taJfUS6xW2g-gHea7kzWLNEZFsdNnnKpX4fVdp0F4fOoXMCehkA_V-Eq6g` (web app deployment, now @2, same URL so WEBAPP_URL still valid). Live was v3 before; **v4 is now live** (open?id= fix, send errors shown, Approve link only used if send works). v3 backup: ~/Documents/quoting agent/live-v3-backup.js. Needed Apps Script API ON at script.google.com/home/usersettings (first push failed until Liam turned it on). Script Properties and keys untouched. **Future updates: edit repo QuotingAgent.gs, copy it over `quoting agent.js` in demo-sheet, `npx clasp push -f`, then the same deploy command (bump nothing else).** Not yet tested by sending a real quote on v4.
- **2026-12-18 client hand-over, practice run PASSED (Liam, second Google account):** Template sheet "TEMPLATE - Quoting agent (clean, do not edit)" id 1JmNSSKPxaciPOi4Xvc_aCHcDYbeDf_FCXItDeQNWKhs, view-by-link; clients use `.../copy`. Script DOES copy with the sheet. Client steps: copy -> Quote settings + Price list -> edit Code.gs lines 15-16 (tradieName/businessName are hard-coded in CONFIG, NOT read from the sheet; TODO make Code.gs read Quote settings) -> add GEMINI_API_KEY script property -> Quoting agent > Set up (run once) -> **Deploy > New deployment > Web app (Execute as Me, Anyone) and set WEBAPP_URL** (without this the Approve button says "unable to open the file") -> test quote. Everything worked. Not yet confirmed: form title shows the client's business name. Closing call script + setup process page (artifact H8PVBDgmyeFPfGuMWxVwHn, private). ElevenLabs agent "Dave - quoting agent setup guide (practice)" agent_1801ma40gws7fjvafx9h3pt9e4dh (no phone number on the account, so browser talk only). One-click setup code (`setUpEverything`) is on branch claude/clasp-status-1218, NOT pushed to any sheet, untested live. Quote-follow-up GST/price in template Price list left mostly blank on purpose.
- **2026-12-18 later: names fix pushed to the TEMPLATE** via clasp (template script ID 1kZsrZbPe_J1VHiWK_Cap4u3WJTBVFCZx36SeiPznIi-OsOlbeE8Ejsyt, cloned in ~/Documents/quoting agent/template-sheet). Code.gs now reads Business name / Tradie name from the Quote settings tab (`names_()`), so clients no longer edit Code.gs lines 15-16 (that setup step is gone from the playbook). Copies made BEFORE this push still have the old code. Code is in PR #4 (branch claude/followups-read-settings); the demo sheet (script 16V_...) still has the old Code.gs but its Quote settings tab is filled so it behaves the same. Mac folder re-shared by Liam and attached; detach when done.
- **2026-12-20 (Liam): get paid BEFORE setup.** Flow: Axel gets a yes -> client fills the quoting agent sign-up form -> pays the Stripe link -> Liam/Noah sets up. **Checked live in Stripe 2026-12-20:** link plink_1UlnrZP11h114nn5IPvjkoNQ (buy.stripe.com/28EcN7fadgxkg4mbot8IU09, AUD, no tax) charges $2,500 setup + $400 first month = $2,900 at sign-up, then $400/month. No trial, so the monthly fee starts on sign-up day, not go-live. To start the monthly at go-live, add trial_period_days (not done; Liam hasn't asked).
- **2026-12-20 training slideshow for Noah:** artifact https://claude.ai/artifact/5nn4pYHnGaQbHyyAsddQvP (10 slides, private to Liam until he shares it; slug 26c8cc0f-6e9b-4b0f-9fd9-37791650c3b4). Plain-language explainer + 7 setup steps + all links. Linked Google files only open for people Liam has shared them with. Still TO DO: share slideshow, template sheet and demo form with Noah; run one full end-to-end test; delete test response in sign-ups sheet + duplicate forms.
- **2026-12-20 HOSTED quoting agent (Liam chose Option A, so tradies need NO Google account and any email works):** one HQ Google Sheet in Liam's account serves all clients. Code in `ai-demos/hosted/Onboarding.gs` + `ai-demos/quote-followup/Code.gs` + `QuotingAgent.gs` (same project, bound to a NEW HQ sheet). Per client: tabs `CODE: Price list / Quote settings / Quotes / Quote requests` + their own phone form. Flow: client pays Stripe -> Noah fills the intake form once (price list pasted as text) -> `onIntake` builds the tabs + form and emails the tradie the form link -> tradie fills the form -> draft quote emailed with Approve button -> PDF to customer. Quotes go out from LIAM'S Gmail (display name = tradie - business) with Reply-To `liam+CODE@gmail.com`; `forwardReplies` (every 10 min) passes customer replies to the tradie and sets Replied. `runFollowUps` loops all clients. Quote Docs are 'anyone with link can edit' so the tradie can open them. Setup: new sheet, paste the 3 files, add ANTHROPIC_API_KEY, run `setUpHq`. NOT tested live (syntax-checked + helper tests only). Catches: Gmail ~100 recipients/day (1,500 Workspace); clients' customer data sits in Liam's Drive (terms should say so); price changes go through Liam/Noah; one shared Claude key unless per-client keys are added. NEXT (needs Mac chat + clasp): create the HQ project, push the 3 files, run setUpHq, test with a second email. The earlier copy-per-tradie design (own Gmail, Allow click) was dropped.
- **2026-12-20 later: hosted test + price photos.** Liam hates paying: use FREE Gemini (GEMINI_API_KEY from aistudio.google.com/api-keys, no card) until clients pay; Onboarding default is still claude, so set 'AI provider' = gemini per client. Mac child chat "Hosted quoting agent: push and test" (session_019HFtFZWp4c1BpJjNadMDJp, unreadable/unmessageable from this chat: untrusted device). HQ sheet "HQ - Quoting agent" 1_OWJHlW5tOhdTIepybjGj2XcK9ToyIfibFQ0teSHtmo has Code, Onboarding, QuotingAgent pushed; Liam ran setUpHq 23:28 and the intake form link arrived. Tip: Apps Script function dropdown only lists the open file's functions. No domain yet (Postmark later, ~5 clients). **Price photo step built, NOT tested, not pushed to HQ:** `ai-demos/hosted/PricePhoto.gs`. Client sends Noah a photo; Noah/Liam forwards to Liam's Gmail with subject `PRICES CODE`; every 10 min Gemini reads it, adds yellow rows to `CODE: Price list`, emails Liam to check. Only owner + Script Property PHOTO_SENDERS (Noah's email) accepted. Run installPricePhotoTrigger once. Google Forms can't do file upload via script.
- **2026-12-21 hosted Google test PASSED end to end (Liam):** intake form -> client tabs + job form -> draft quote ($269.50, Gemini) -> Approve (needed WEBAPP_URL: Deploy > New deployment > Web app, Execute as Me, Anyone, then Script property WEBAPP_URL) -> quote to customer Gmail. Mail to iCloud lands in junk. Bugs: phone numbers lose leading 0 (Sheets turns them into numbers); price box with just "100$" fails ("no usable price lines"). Setup wasn't automatic for WEBAPP_URL. **Liam wants a real APP so Noah does no links/scripts/keys (2026-12-21, "just start working out how to turn it into an app"). Plan: `ai-demos/app/PLAN.md` (Vercel + Supabase + Gemini, installable web app, admin onboarding page, photo prices, follow-ups, Stripe later).** Google version stays for first clients meanwhile.
- **2026-12-21 APP slice 1 BUILT (not run live):** `ai-demos/app/web` (Next.js + Supabase, JS). Tradie magic-link login, New quote -> Gemini draft -> Approve and send, quote list + status, Prices page (typed or photo via Gemini vision), /admin new-client page for Noah, public printable quote page. Logic tests pass (`npm test`), `next build` passes. Go-live steps in `ai-demos/app/web/README.md`. **Needs from Liam: free Supabase + Vercel accounts (GitHub login); then Claude does the setup.** Not built: follow-ups cron, Stripe webhook, PDF, email service (needs domain or Brevo).
- **2026-12-21 APP LIVE on Vercel:** https://quoting-app-chi.vercel.app (team Halvyr, project quoting-app prj_N2nFKQ1rpN6xMQA73CjUkJv2LvHN, team_mPLy1p5A3tY5ETIyCCDc7whv). Supabase project ref jykgvjfnojtuqcnbgrpr (Sydney), tables created. Liam's GitHub is suspended, so deploys go by Vercel REST API (POST /v13/deployments with inline base64 files) using a Vercel token Liam saved as an environment network secret for api.vercel.com (expires in 7 days; ask for a new one via request_credential). Env vars set by Liam in Vercel (his Gemini var is named `Gemini_API_Key`; code accepts both). Supabase uses new key names: publishable = ANON var, secret = SERVICE_ROLE var. Brand-name shortlist (unchecked on ABN/IP Australia/domain): Halvyr (Vercel team name, top pick), Velkra, Kaldeo, Veldra, Sorvane. Supabase Auth URL config DONE by Liam. **Restyled 2026-12-21 to a Vercel-like dark layout (Geist font, breadcrumb top bar, tabs) and made a multi-section platform: dashboard of sections from `lib/modules.js` (Quoting agent live; follow-ups, AI consulting, knowledge base, enquiry replies 'coming soon'). Liam wants the app to grow beyond quoting, sections added over time.** Liam disliked a pasted 'RelayVoice' AI-receptionist landing brief as the app layout; sales page about quotes is a separate, unstarted idea. STILL TO DO: first sign-in test (Site URL + redirect = the Vercel URL), sign in and test with a fake client, then follow-ups/Stripe/email service.
- **2026-12-21 app sign-in WORKS (Liam signed in on the live app).** Supabase free email limit (2-3/hr) hit, so custom SMTP via Brevo free (login c9cd49001@smtp-brevo.com, host smtp-relay.brevo.com:587, sender liamduhigg@gmail.com; key lives only in Supabase). Login page now finishes sign-in itself. Sign-in emails from a Gmail sender land in SPAM; real fix = own domain (~$20/yr) + Brevo domain auth. Next: /admin fake client, draft a quote, customer email via Brevo API.
- **2026-12-21 app tested end to end by Liam:** /admin created a test client, tradie login, quote drafted ($319, correct) and customer email SENT via Brevo API (EMAIL_PROVIDER=brevo, EMAIL_FROM=Liam's gmail, EMAIL_API_KEY in Vercel; likely spam until own domain). Fixes: SQL grants to service_role (new Supabase projects need them), maxDuration 60 on AI routes. **Draft quote editing added (Edit quote button: lines from price list, extras, title, description; totals recalculated server-side), deployed, not yet tried by Liam.** Still to do: follow-ups cron, Stripe webhook, PDF, domain.
- **2026-12-21 QUOTE FOLLOW-UPS BUILT + LIVE in the app:** Vercel cron daily 22:00 UTC (9am Sydney) -> `/api/cron/followups` (needs CRON_SECRET env, set). Chases `open` quotes on day 2/7/14 after sent_at by email from the tradie's name, reply-to the tradie; stops when tradie marks replied/won/lost. Logic in `lib/followups.js` (tested). Live check: auth works, 1 open quote found, none due yet (first real send due ~2026-12-23 for the test quote to Liam's gmail). Draft editing tested OK by Liam. Gemini calls now time out at 25s per model then fall back. Still to do: own domain (spam), Stripe webhook, PDF, renew Vercel token (~7 days from 12-21).
- **2026-12-21 Noah's guide for the new app** (private artifact, Liam must share it): https://claude.ai/artifact/BiWh6XHsSc4N5pgRJBqnpf (slug 56c72dd8-4b62-4126-8ae1-8465fdb3d660). Replaces the old slideshow (5nn4pYHnGaQbHyyAsddQvP, outdated copy-per-tradie flow). Noah still needs admin access: add his email to ADMIN_EMAILS in Vercel (comma separated); waiting on Noah's email from Liam. Vercel token renewal reminder ~2026-12-26.
- **2026-12-21 app RESTYLED (Liam: 'boring and basic', likes Duolingo):** navy #0b1426 + safety orange #ff7a1a, Nunito font, chunky 3D buttons, quote status pills, dashboard 'G'day, Name' + nudge bubble + stats (week streak, quotes this week, $ won, win rate), follow-up progress bar (Draft > Sent > Day 2/7/14) on quotes, confetti + 'Job won!' card when marked Won. Helpers in `lib/ui.js` (tested), components in `components/Bits.js`. Deployed.
- **2026-12-21 Noah added as admin** (Liam edited ADMIN_EMAILS in Vercel himself, comma separated; a privacy hook blocks Claude from sending email addresses to the Vercel API, so Liam sets email env vars by hand; redeployed). Liam has a Discord call with Noah 9pm 2026-12-21 to run the full flow test; Liam must share Noah's guide artifact with him first.
- **2026-12-21 Google sign-in added to the app** (login page has 'Continue with Google'; other providers via env NEXT_PUBLIC_LOGIN_PROVIDERS, e.g. google,azure; Apple costs US$99/yr so skipped). Google OAuth client made by Liam in Google Cloud, enabled in Supabase; Liam reports it works. Sign-in must use the email saved on the client. Calendar plan for the team: Tobey (Sydney) makes a Google Calendar appointment schedule, 6-9pm Sydney Mon-Fri (= Europe morning, Jensen's call time) 15 min slots; Noah makes a 30-min setup schedule, sent only after the client pays. Jensen/Axel/Noah: Tobey may be Axel's name (unconfirmed).
- **2026-12-21 app RESTYLED again (Liam picked from a Marco Perez TikTok palette video): Oat #EFE9DC background, Pine #173C35 top bar/text, Persimmon #DE6941 buttons. Light theme. Laptop dashboard now two columns: stats, recent quotes, tools on the left; side panel with $ out with customers, next chases, to-do. Deployed. Not checked visually with real data (only login page screenshot); Liam to eyeball.**
- **2026-12-21 'Tell me when it's ready' buttons** on the coming-soon cards (AI consulting, knowledge base, enquiry replies). Tap -> POST /api/interest -> emails Liam (EMAIL_FROM) who wants what, so we build the most-wanted tool first. No DB table. Deployed, not yet tapped live.
- **2026-12-21 Noah script ON THE APP:** admin-only page /admin/script (tab 'Noah script'): client text (copy button), setup call script, troubleshooting, objections. Content in `lib/noahScript.js`, served via admin-checked /api/admin/script. Also an Obsidian copy in `noah-vault/` (emailed to Liam as 'Noah script.md'). Deployed.
- **2026-12-21 ElevenLabs practice agent for Noah:** "Noah practice: tradie on a setup call" agent_6001mac5avbme0vtsnh07wvy3apq (voice Jack, relaxed Aussie). Plays Dave, a plumber who paid; Noah runs the 8-step setup call; Dave raises objections, makes up ABN/licence/prices, then coaches Noah with a score. Say 'end practice' for feedback, 'harder' for a tougher Dave. Browser talk only (no phone number). Link tool returned no URL; try https://elevenlabs.io/app/talk-to?agent_id=agent_6001mac5avbme0vtsnh07wvy3apq (may need an ElevenLabs login on Liam's account).
- **2026-12-21 PRACTICE PLATFORM for Noah (admin tabs Practice + Feedback):** /practice = 4 levels, each a 'Talk' link to ElevenLabs (https://elevenlabs.io/app/talk-to?agent_id=ID). L1 Barb friendly landscaper agent_5401mac5e4e6en2a58wv3kzf5v40; L2 Dave plumber agent_6001mac5avbme0vtsnh07wvy3apq; L3 Kev rushed sceptic agent_7001mac5e696e6x9aepqa5h8e7e8; L4 Sandra angry customer agent_1501mac5e81aev4vp3fxdjxh0kdt. Each agent scores setup_quality 0-100 + steps_missed, best_moment, better_line. /practice/feedback lists recent calls + transcripts via /api/practice/feedback (admin only) and NEEDS env ELEVENLABS_API_KEY in Vercel (Liam sets by hand; shows 'Feedback is off' until then). Code: lib/practice.js. Deployed, share link and score fields not tested live.
- **2026-12-21 Noah call DONE, went well (Liam).** Not confirmed which parts of the test flow they ran.
- **2026-12-21 Jensen calling Australia from Italy:** he already pays for a Kogan (AU) plan. Plan: test Kogan Wi-Fi Calling on home Wi-Fi with data roaming off, ring Liam, check balance (Kogan's site doesn't say if it works overseas). If it fails, Telstra/Boost prepaid (Telstra's site says Wi-Fi calls back to Australia have no extra charge overseas; user reports are mixed). Separate Italian data SIM only if he needs internet away from Wi-Fi. Liam has messaged Jensen; waiting on reply. Reselling a global SIM plan: idea parked.
- **How Liam wants replies (2026-12-20):** note key info from each chat in this file, and reply with only the relevant facts. No filler.
- **Free Gemini version (2026-12-13):** `QuotingAgent.gs` now has `QA.provider` = 'gemini' (free, key `GEMINI_API_KEY` from aistudio.google.com/api-keys, tries gemini-3.8-flash then gemini-3.5-flash-lite) or 'claude' (paid). Mock-tested only; Gemini API shape NOT verified live. Free tier: Google may use prompts to improve products, so use Claude for paying clients.
- **Stripe payment links DONE 2026-12-12 (live, no GST):**
  Quoting agent $2,500 setup + $400/month: https://buy.stripe.com/28EcN7fadgxkg4mbot8IU09
  Quote follow-ups $500 setup + $200/month: https://buy.stripe.com/28E28t2nrch4cSa3W18IU0a
  Both forms' confirmation messages now show their Stripe link (Liam did it). Scripts updated
  with the links for future runs. Delete the test response in the quoting sign-ups sheet.
- **Sales kit (2026-12-12), all in Drive:** "Sales kit: START HERE (Jensen + Axel)"
  13rYxIquzDBYwJE4SQUor5S8JU3y_2oKDB1TQDR8EZXU (process + every link); "Email + text
  templates" 1uQDEYYInU_Tq1XlPVfgyA4Lsu94CTicWlzKX11Jsh80 (12 templates); "Client one-pager"
  1yZ_SdIx1v4lX1DcKk_wPd0wAnlS-jBPTfDtmdaRRA_M (needs link sharing on); "L Duhigg service
  terms" 1_IgVAFSbSwyJEmCMsVYvY95kDi23_HbdvIqsz9KSCAA; "New client onboarding checklist"
  1BSd-81iVL03S3J3nfUxzFBYxFqXlHiSs7HRbHGhbxH8. Live sign-up forms: quote follow-ups
  1MqB8K5mWz-eFSLyB0TN-UVm1lJvEr_ajxnxEnCFl0Jo, quoting agent
  1bFTaQGTQnhqkpQvhv3uU5Iop0fbj_YK5xVmRk6Bz068 (older duplicates 1qcKthol... and 19AuPyil...
  can be deleted). "L Duhigg prices" doc 1Y5tAAM35_RLo2HZT7VBfmEntfHigDqFT21a8w5DqVGU.
- **Meeting reminders (2026-12-12):** `ai-demos/meeting-reminders/MeetingReminders.gs`.
  Checks the calendar every 5 min; meetings titled "15 min: ..." get client reminders 1 day,
  3h, 1h and 10 min before (email; SMS optional via ClickSend). Client = first guest not in
  teamEmails; description lines "Name:" and "Phone:". Mock-tested. Emailed to Liam; he must
  paste it, add Jensen/Axel emails to teamEmails, run turnOnReminders.
- **Error alerts added 2026-12-13** to Code.gs, QuotingAgent.gs, MeetingReminders.gs: any
  failure emails the script owner 'PROBLEM: ...' (max once an hour). Updated scripts emailed.
- **Current staff docs (2026-12-12, v with quoting agent):** "Jensen's pack: cold calls
  (quotes)" 1ffP14V2nIhpz8RYUIL4BTflCGoWf12IwfHnOpscpdu4 (co-founder version) (keeps Liam's own edits: own
  script, price note) and "Axel's pack: running meetings (quotes)"
  1vJ9B9qlxAPWu91QvZl8Z7pcFJ9enew5aEIqkD4PVfRk (both prices filled in). Previous
  versions renamed "OLD - ...". Drive connector can't edit doc text, so updates = new doc
  + rename old.
- **Lead offer from 2026-12-12: quote follow-up automation** (receptionist pitch
  wasn't landing). Chases unanswered quotes day 2/7/14 by email/SMS from the
  tradie's name, stops on reply. Suggested price ~$500 setup + $150-250/month (not
  confirmed). Built: tab 1 of the demo artifact; `ai-demos/quote-followup/Code.gs`
  (Apps Script, tested with mocks); Drive "Quote follow-ups (client template)" sheet
  and "Quote follow-up kit: setup steps + script" doc. Upsell path: quote follow-up
  -> quoting agent/audit; Call Cover as add-on. "Jensen's starter pack v2: quote
  follow-ups first" in Drive (v1 renamed OLD). Axel's pack still pitches Call Cover.
- **Older team notes (superseded by Roles above):** Axel books meetings ($100 per held meeting; "Axel Starter Pack" emailed
  2026-12-11). Jensen runs meetings and also cold-calls. Drive docs made 2026-12-12:
  "Jensen's starter pack: Call Cover + AI audits" (pay still blank) and "AI audit
  call sheet (for Liam)".
- **Demo page:** `ai-demos/index.html`, published as artifact "AI systems for trades
  businesses" (slug 48aaf76d-7f1d-452f-be94-a84ef4172f7c). Made-up Kestrel Plumbing;
  quoting agent, knowledge base chat, audit calculator. Uses Claude in-page with a
  built-in fallback.
- **Old notes, what it sold:** websites for local Sydney businesses that don't have one yet:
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
- Laptop folder shared via Remote Control on 2026-12-18 ("quoting agent" on Liam's MacBook Air); attaching it removed the voice-call button in that chat, so detach when done. **Detached by Liam 2026-12-18 after clasp work finished.**

## The repo

- `index.html`: the L Duhigg one-page site. **Rewritten 2026-12-16 as an AI automation agency for trades (Liam wants to sell many automations, not just quoting): quote follow-ups, quoting agent, staff knowledge base, enquiry replies, reminders/admin, custom; prices shown: $500+$200/mo and $2,500+$400/mo. Not live yet (needs GitHub Pages or a host).** Single file, no build step.
  Fonts: Bricolage Grotesque (display) + Figtree (body). Colours: harbour teal
  `#0d5c63`, sun yellow `#f2b84b`, paper `#f4f6f5`. Has a dark mode.
- Work goes on a `claude/...` branch, then gets merged to `main`.

## Liam's to-do (as of 2026-12-13)

- [x] Jensen + Axel already emailed their docs (Liam, 2026-12-15); send them the two v2 links
- [ ] Share Call Tracker v2 with Jensen + Axel (editor, by email) and the demo artifact with Axel
- [ ] Agree co-founder split with Jensen in writing; decide Axel's pay
- [ ] Delete duplicate forms (1qcKthol..., 19AuPyil...) + test responses; test both form links
- [ ] Laptop: install meeting reminders (updated script, add Calendar API service, teamEmails)
- [ ] Laptop: quoting agent demo sheet (needs API key credit; or ask for free Gemini version)
- [ ] Before first client: ClickSend for SMS (optional), accountant/lawyer look at terms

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

## Tools set up

- **treg** (treg.to, a pay-per-call catalog of 4,400+ data and AI tools) set up
  on 2026-12-16 for team `liamduhigg-s-team`, $1.00 free credit (about $0.999
  left). Cloud containers are wiped between sessions, so reinstall each time with
  `curl -fsSL https://treg.to/install.sh | sh -s -- --token <token>`. Ask Liam
  for the team token; never commit it.
- Liam mainly wants treg for **content**: reverse-engineering viral TikTok/Reels
  (pull top videos in a niche, extract hooks and scripts, make new versions).
  Useful treg skills: `make-ugc`, `doomscroll` (reinstall with
  `treg skill bootstrap --skills make-ugc,doomscroll`). Video generation costs
  real money: agree a total with Liam before generating.
