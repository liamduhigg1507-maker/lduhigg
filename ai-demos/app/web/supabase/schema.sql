-- Run once in Supabase: SQL Editor > New query > paste > Run.
create extension if not exists pgcrypto;

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  business text not null,
  tradie_name text not null,
  email text not null unique,          -- the tradie's login email (any provider)
  abn text, licence text, phone text,
  prices_include_gst boolean default false,
  deposit_pct numeric default 0,
  terms text, rules text,
  valid_days int default 30,
  provider text default 'gemini',      -- gemini (free) or claude (paid)
  status text default 'live'
);

create table if not exists price_items (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete cascade,
  item text not null, unit text default 'each', price numeric not null, notes text default '',
  from_photo boolean default false
);

create table if not exists quotes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete cascade,
  created_at timestamptz default now(),
  customer_name text, customer_phone text, customer_email text, address text,
  job text, urgency text,
  title text, scope text,
  lines jsonb default '[]', extras jsonb default '[]', assumptions jsonb default '[]', questions jsonb default '[]',
  confidence text,
  subtotal numeric, gst numeric, total numeric, deposit numeric, deposit_pct numeric,
  status text default 'draft',          -- draft, open, replied, won, lost
  public_token text unique default encode(gen_random_bytes(16), 'hex'),
  sent_at timestamptz,
  followups_sent int default 0
);

-- The app reads and writes only through its server routes (service role key). Block direct access.
alter table clients enable row level security;
alter table price_items enable row level security;
alter table quotes enable row level security;
