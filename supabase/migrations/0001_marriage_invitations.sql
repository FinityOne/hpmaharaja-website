-- Marriage invitation system — schema.
--
-- Apply with the Supabase CLI (`supabase db push`) or by pasting into the SQL
-- editor of whichever Postgres the site is pointed at. The site talks to these
-- tables over PostgREST with the service-role key from the server only; see
-- src/lib/invitations/store-postgrest.ts.
--
-- SECURITY NOTE
-- -------------
-- Row level security is enabled with NO policies on both tables. That is
-- deliberate: it means the anon and authenticated roles can read nothing at
-- all, even if the publishable key leaks into the browser. Only the
-- service-role key (which bypasses RLS and never leaves the server) can touch
-- these rows. Do not add a policy "so the client can read it" — the client is
-- never supposed to read it.
--
-- Raw invitation tokens are NOT stored. Only their SHA-256 hash is, so a
-- database dump cannot be replayed as a set of working invitation links.

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------- invitations

create table if not exists public.marriage_invitations (
  id                uuid primary key default gen_random_uuid(),

  -- SHA-256 of the raw token, hex encoded. Unique so lookup is a single
  -- indexed equality check and two invitations can never collide.
  token_hash        text not null unique,

  -- Everything below is Heran's own note-keeping about the introduction.
  -- `recipient_first_name` is optional on purpose: plenty of introductions
  -- arrive as "my mum's friend's daughter" with no name attached yet.
  recipient_first_name text,
  invitation_type   text not null,
  personal_message  text,
  intro_source      text,
  referred_by       text,
  internal_notes    text,

  -- Whether this link may open the private biodata.
  biodata_access    boolean not null default false,

  expires_at        timestamptz,
  revoked_at        timestamptz,

  -- Heran ticks this himself after he sends the message. Nothing about the
  -- recipient's behaviour is recorded — no opens, no views, no device data.
  marked_sent_at    timestamptz,

  -- The last message draft saved from the composer, so he can come back to a
  -- half-written introduction instead of starting over.
  saved_draft       text,

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists marriage_invitations_created_at_idx
  on public.marriage_invitations (created_at desc);

alter table public.marriage_invitations enable row level security;
alter table public.marriage_invitations force row level security;

-- ------------------------------------------------------------- responses

create table if not exists public.marriage_connection_responses (
  id                uuid primary key default gen_random_uuid(),

  invitation_id     uuid references public.marriage_invitations (id) on delete set null,

  -- SHA-256 of the withdraw token, hex encoded. Lets her pull her own details
  -- back out without an account and without an email round-trip.
  withdraw_token_hash text not null unique,

  first_name        text not null,
  contact_method    text not null,
  contact_value     text not null,
  general_location  text,
  introduction      text,
  preferred_time    text,

  -- Recorded because consent has to be auditable, not because it is optional:
  -- the form will not submit without it.
  consented_at      timestamptz not null,

  withdrawn_at      timestamptz,

  created_at        timestamptz not null default now()
);

create index if not exists marriage_connection_responses_invitation_idx
  on public.marriage_connection_responses (invitation_id);

alter table public.marriage_connection_responses enable row level security;
alter table public.marriage_connection_responses force row level security;

-- --------------------------------------------------------------- retention

-- Deletes withdrawn responses after 30 days and expired, never-answered
-- invitations after a year. Call it from pg_cron, or from anywhere, whenever
-- a retention sweep is wanted:
--   select cron.schedule('marriage-retention', '0 4 * * *',
--                        'select public.marriage_retention_sweep()');
create or replace function public.marriage_retention_sweep()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.marriage_connection_responses
   where withdrawn_at is not null
     and withdrawn_at < now() - interval '30 days';

  delete from public.marriage_invitations i
   where i.expires_at is not null
     and i.expires_at < now() - interval '365 days'
     and not exists (
       select 1 from public.marriage_connection_responses r
        where r.invitation_id = i.id
     );
$$;
