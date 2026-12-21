# Quoting agent web app (slice 1)

Next.js + Supabase. Tradie signs in by emailed link, drafts quotes, approves, manages prices (typed or photo). Admin page (Noah) adds clients.
Built 2026-12-21. Compiles and the quote logic is tested (`npm test`). NOT run against a real Supabase/Vercel yet.

## Go live (one time, Liam/Claude)
1. Supabase (supabase.com, sign in with GitHub): New project. SQL Editor: paste `supabase/schema.sql`, Run.
   Auth > Providers: Email on (magic link). Auth > URL Configuration: Site URL = the Vercel address.
   Project Settings > API: copy Project URL, anon key, service_role key (keep the last one secret).
2. Vercel (vercel.com, sign in with GitHub): Add New Project > this repo, Root Directory `ai-demos/app/web`.
   Environment variables: everything in `.env.example` (GEMINI_API_KEY is free, ADMIN_EMAILS = Liam + Noah).
3. Email: sign-in links work on Supabase's built-in email straight away (about 3 an hour, enough to test).
   For quotes to customers add EMAIL_PROVIDER + EMAIL_API_KEY + EMAIL_FROM (Resend needs a domain; Brevo can use one verified address).
4. First client: sign in at /login with an ADMIN_EMAILS address, open /admin, create the client, then sign in as that tradie.

## Not built yet
Follow-ups (day 2/7/14 cron), Stripe webhook, PDF file (customers get an HTML email + printable page), inbound reply handling (replies go straight to the tradie via Reply-To).
