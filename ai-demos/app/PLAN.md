# Quoting agent as a real web app (plan, 2026-12-21)

Why: the Google version works (tested end to end 2026-12-21) but setup is links, scripts, keys, deploys.
Goal: Noah (or nobody) onboards a tradie in one screen. Tradie logs in on a phone, fills a job, taps Approve.

## What the user sees
- **Tradie (phone, installable like an app, no store):** log in by emailed link -> New quote (customer, job, urgency) -> draft appears -> Approve and send -> list of quotes with status (Open, Replied, Won, Lost) -> Prices page (edit, or upload a photo) -> Settings.
- **Noah/Liam (admin page):** New client form (business, tradie email, GST, deposit, rules, prices pasted or photo) -> invite email goes out. Paid clients can later create themselves (Stripe webhook).

## Stack (all have free tiers, $0 to start)
- Hosting + app: Vercel (Next.js).
- Login, database, photo storage: Supabase.
- AI: Gemini free key now; Claude per client once paid. Same rule as today: AI only picks items from the price list; code does totals, GST, deposit.
- Quote PDF: made on the server from HTML.
- Email: needs a service (Gmail 100/day limit goes away). Resend or Brevo. Resend needs a domain to send to other people; Brevo free can send from a verified single address. Buy a .com.au (~$20/yr, ABN ok) when first real client is signed.
- Follow-ups day 2/7/14: scheduled job (Vercel cron). Replies go straight to the tradie (Reply-To), tradie taps Replied/Won/Lost. No inbox reading needed.
- Stripe: existing links; webhook marks client Paid. Later.

## Build order
1. Tradie app: login, job form, AI draft, approve and send, quote list. (reuse prompts and totals logic from QuotingAgent.gs)
2. Prices page with photo upload (Gemini vision, same idea as hosted/PricePhoto.gs).
3. Admin onboarding page for Noah.
4. Follow-ups + status buttons.
5. Stripe webhook, then self sign-up.
Keep the Google version running for the first clients until step 3 works.

## Needs from Liam
- Free Supabase account, free Vercel account (GitHub login). Free Gemini key already made.
- Later: a domain.
