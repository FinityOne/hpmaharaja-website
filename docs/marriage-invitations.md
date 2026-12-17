# The marriage invitation system

A private, per-person introduction system sitting alongside the public biodata
at `/marriage`. Heran generates one link per introduction, writes the message
himself, and sends it himself. She opens the link without an account, reads as
much as she wants, and either gets in touch or closes the tab.

Nothing in it observes her. There is no open tracking, no pixel, no view count,
no device or location data and no per-visitor history. What the system knows is
what Heran recorded and what she chose to tell him.

---

## Contents

- [Routes](#routes)
- [Database](#database)
- [Environment variables](#environment-variables)
- [First-time setup](#first-time-setup)
- [Security decisions](#security-decisions)
- [Privacy decisions](#privacy-decisions)
- [Where the code lives](#where-the-code-lives)
- [Verification](#verification)
- [Limitations and remaining work](#limitations-and-remaining-work)

---

## Routes

### Public — no account, token in the URL is the credential

| Route | What it is |
|---|---|
| `/marriage/invite/[token]` | Her landing page: greeting, portrait, Heran's note, and three ways on. |
| `/marriage/invite/[token]/biodata` | The formal biodata as a web page. Only when the invitation grants it. |
| `/marriage/connect` | Expressing interest. Takes `?t=<token>` but works without one. |
| `/marriage/connect/withdraw/[token]` | Her own link to withdraw and have her details removed. |

### Admin — passphrase required

| Route | What it is |
|---|---|
| `/admin/login` | Passphrase form. |
| `/admin/marriage/invitations` | The list, with edit / new link / mark sent / revoke / renew / delete. |
| `/admin/marriage/invitations/new` | The generator. |
| `/admin/marriage/invitations/[id]` | One invitation: her reply, the message composer, and the editable details. |

Every one of these is `force-dynamic`, excluded from `sitemap.ts`, disallowed in
`robots.ts`, carries `noindex` page metadata, and is served with
`X-Robots-Tag: noindex, nofollow, noarchive, nosnippet, noimageindex` and
`Cache-Control: private, no-store` from `src/middleware.ts`. The invitation
pages deliberately publish **no** Open Graph or Twitter card, so a private link
pasted into a group chat unfurls as a bare URL rather than as a card with
Heran's portrait and a headline about marriage.

---

## Database

Two tables, created by `supabase/migrations/0001_marriage_invitations.sql`.

### `public.marriage_invitations`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` pk | |
| `token_hash` | `text` unique | **SHA-256 of the token, hex.** The raw token is never stored. |
| `recipient_first_name` | `text` | Optional — many introductions arrive without a name. |
| `invitation_type` | `text` | One of the six ids in `src/lib/invitations/types.ts`. |
| `personal_message` | `text` | Shown to her, signed in Heran's name. |
| `intro_source` | `text` | Where the introduction came from. |
| `referred_by` | `text` | Shown to her as "… suggested I get in touch." |
| `internal_notes` | `text` | **Never rendered on any public page.** |
| `biodata_access` | `boolean` | Default `false`. Gates the biodata page. |
| `expires_at` | `timestamptz` | Null means never. |
| `revoked_at` | `timestamptz` | Set by Revoke, cleared by Renew. |
| `marked_sent_at` | `timestamptz` | Heran's own tick. Nothing observes delivery. |
| `saved_draft` | `text` | The last draft saved from the composer. |
| `created_at`, `updated_at` | `timestamptz` | |

### `public.marriage_connection_responses`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` pk | |
| `invitation_id` | `uuid` fk | `on delete set null` — her message outlives the link it arrived through. |
| `withdraw_token_hash` | `text` unique | SHA-256 of her withdraw token. |
| `first_name` | `text` | |
| `contact_method`, `contact_value` | `text` | |
| `general_location` | `text` | A city. Not an address. |
| `introduction`, `preferred_time` | `text` | Optional. |
| `consented_at` | `timestamptz` not null | The form will not submit without it. |
| `withdrawn_at` | `timestamptz` | |
| `created_at` | `timestamptz` | |

### Access policy

Both tables have **row level security enabled with no policies at all**, and
`force row level security` on top. The `anon` and `authenticated` roles can read
nothing, so a leaked publishable key is worth nothing here. The only way in is
the service-role key, which lives in `SUPABASE_SERVICE_ROLE_KEY`, is read only by
`src/lib/invitations/store-postgrest.ts`, and that module is marked
`server-only`.

Do not add a policy "so the client can read it". The client is never supposed to
read it.

### Retention

`public.marriage_retention_sweep()` deletes withdrawn responses after 30 days
and expired, never-answered invitations after a year. It is not scheduled
automatically — attach it to `pg_cron` when wanted:

```sql
select cron.schedule('marriage-retention', '0 4 * * *',
                     'select public.marriage_retention_sweep()');
```

---

## Environment variables

| Variable | Required | What it does |
|---|---|---|
| `ADMIN_PASSWORD_HASH` | **Yes, for admin** | PBKDF2-SHA256 of the admin passphrase. Generate with `npm run admin:password`. |
| `ADMIN_SESSION_SECRET` | **Yes, for admin** | HMAC key for the admin session cookie. Changing it signs every session out at once. |
| `SUPABASE_URL` | **Yes, in production** | Project URL. Without it the file store is used. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Yes, in production** | Service-role key. Server-only — never give it a `NEXT_PUBLIC_` prefix. |
| `NOTIFY_EMAIL` | No | Where connection notices go. Defaults to `heran@finityone.com`. |
| `RESEND_API_KEY` | No | Send notices through Resend. Without it they are logged. |
| `NOTIFY_FROM` | No | Verified sender. Required alongside `RESEND_API_KEY`. |
| `NEXT_PUBLIC_SITE_URL` | No | Canonical origin, already used sitewide. Generated links are built from it. |

With `ADMIN_PASSWORD_HASH` or `ADMIN_SESSION_SECRET` missing, **the admin area
refuses every request** rather than defaulting open.

The hash format is `pbkdf2.<iterations>.<salt>.<hash>` — dots, not the
conventional dollar signs, because dotenv expands `$210000` inside a `.env.local`
value and silently mangles the hash. See the note in `src/lib/admin-auth.ts`.

---

## First-time setup

```bash
npm install
npm run admin:password        # prompts, then prints both admin variables
```

Paste the two variables into `.env.local`, then:

```bash
npm run dev                   # works with no database — see below
```

For production, apply the migration to a Postgres with PostgREST in front of it
(Supabase, or anything compatible) and set `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` in the Vercel project:

```bash
supabase db push
# or paste supabase/migrations/0001_marriage_invitations.sql into the SQL editor
```

### The two stores

This was the first feature on the site to need rows at all — everything else is
content-as-data in `src/lib/`. Rather than wire the pages to one vendor,
persistence goes through the `InvitationStore` interface in
`src/lib/invitations/store.ts`, with two implementations:

- **`store-postgrest.ts`** — used whenever `SUPABASE_URL` and
  `SUPABASE_SERVICE_ROLE_KEY` are both set. This is production. It talks to
  PostgREST over plain `fetch`; no client library was added, because every call
  is a single-table read or write.
- **`store-file.ts`** — a JSON file under `.data/`, used when they are not. This
  exists so the feature runs, demonstrates and reviews with no infrastructure at
  all.

**The file store is not a production store.** A Vercel function's filesystem is
read-only outside `/tmp` and per-instance, so writes would be lost. `store.ts`
logs a warning on boot if it is reached in production, and the admin list shows a
banner. `.data/` is gitignored — it contains real names and contact details.

---

## Security decisions

**Tokens.** 32 bytes from the OS CSPRNG, base64url — 43 characters, ~256 bits.
Only `sha256(token)` is stored, so a database dump cannot be replayed as working
links. Unsalted SHA-256 is correct here and would be wrong for a password: the
input is already uniform randomness, so there is no dictionary to attack, and a
per-row salt would turn lookup-by-token into a table scan.

**The URL carries nothing but the token.** No name, no handle, no referrer, no
type — enforceable by reading `src/lib/invitations/links.ts`. Forwarding a link
leaks nothing about who it was for.

**Enumeration.** Expired, revoked and never-existed all render the *same page
with the same words* and answer `200`. A 404 on one token and a 403 on another is
an enumeration oracle built out of status codes. A link without biodata
permission is answered exactly as a dead link is, so the page's existence does
not advertise itself. Lookups are rate limited and shape-checked before the
database is touched.

**Authorization is server-side and centralised.** Every public page goes through
`authorizeToken()` / `authorizeBiodata()` in `src/lib/invitations/access.ts`. The
pages never read the store, never compare dates and never decide what counts as
valid.

**Admin auth is doubled on purpose.** `src/middleware.ts` guards navigation to
`/admin`; `assertAdmin()` / `requireAdmin()` guards every admin page and *every
server action*. A `"use server"` export is a public HTTP endpoint whose id ships
in the client bundle, and middleware's matcher is not a substitute for checking
the session where the work happens. Either layer alone would be sufficient. That
is the point.

**Sessions.** `<expiry>.<hmac-sha256(expiry)>`, HttpOnly, SameSite=Lax, Secure in
production, 8 hours. It carries no identity because there is only one identity,
and it is signed so the expiry cannot be extended in the browser.

**Passphrase.** PBKDF2-SHA256, 210,000 iterations, 16-byte salt, via
`crypto.subtle` so the same module runs in middleware. Login is rate limited, and
every failure returns one identical sentence.

**Input.** Everything from a form is trimmed, length-capped, and — for anything
from a fixed list — checked against that list rather than trusted, in
`src/lib/invitations/validate.ts`. The `next` parameter on login accepts only a
same-site path, rejecting protocol-relative `//evil.example`.

**Spam.** A fixed-window rate limiter (`src/lib/rate-limit.ts`) keyed by a salted
hash of the client IP — the raw IP is never stored, and entries are evicted as
their window passes, so the bucket is not a visitor log. Plus an off-screen
honeypot field on the connection form, answered as though it succeeded.

**No messaging automation.** The composer produces text and puts it on the
clipboard. There is no send button, no social API, no scheduling. Heran opens the
app, reads what he is about to send, and sends it himself.

---

## Privacy decisions

**Her contact details never travel by email.** The notification says that
somebody wrote, her first name, her preferred method and roughly where she is —
enough to decide when to reply. Her actual number or address and anything she
wrote stay on the admin page, one tap away. Email is not a confidential channel.

**The form asks for as little as possible.** First name, a way to reach her, and
consent. No surname, date of birth, address, income, family background or photo.
A city is explicitly described as enough, and said so on the label.

**She can withdraw without asking anybody.** The confirmation screen gives her a
link that removes her details. One tap, no confirmation dialog, no reason box, no
account. It is a button rather than a link that acts on load, because inbox
scanners prefetch links.

**Deleting an invitation does not delete her.** `on delete set null` keeps her
message standing. Heran tidying his notes is not a way to erase someone who wrote
to him; her own withdraw link is, and only she holds it.

**Content lives once.** The biodata page is a different *arrangement* of
`src/lib/marriage.ts` — terse and dense, ordered the way a biodata is read — not
a second copy. Editing a fact in that file changes the public profile and the
private biodata together.

**The biodata is a web page, not a PDF.** A PDF is unreadable on a phone without
pinching, invisible to a screen reader when it is really a scan, impossible to
revoke once downloaded, and outlives the invitation in a Downloads folder. The
page reflows, reads aloud, prints cleanly, and stops answering the moment the
invitation is revoked — there is no file in `/public`, no bucket and no signed
URL to forward.

---

## Where the code lives

```
src/lib/invitations/
  types.ts            invitation types, tones, lengths, contact methods, status
  tokens.ts           generation and hashing
  access.ts           the server-side authorization every public page uses
  store.ts            the InvitationStore interface + adapter selection
  store-postgrest.ts  production adapter (Supabase / PostgREST over fetch)
  store-file.ts       development adapter (JSON under .data/)
  rows.ts             snake_case <-> camelCase, shared by both adapters
  validate.ts         input validation for every form
  messages.ts         the message templates — all the copy for drafts
  content.ts          all the copy for the invitation and connect pages
  links.ts            the only place that builds invitation URLs
src/lib/
  admin-auth.ts       passphrase hashing + session cookie (edge-safe)
  admin-guard.ts      requireAdmin / assertAdmin
  rate-limit.ts       fixed-window limiter and the limits themselves
  notify.ts           telling Heran somebody wrote
src/middleware.ts     the /admin gate and the noindex / no-store headers
scripts/admin-password.mjs
supabase/migrations/0001_marriage_invitations.sql
```

Copy is data, as everywhere else on this site: to reword the landing page edit
`content.ts`, to change how drafts read edit `messages.ts`, to add an invitation
type or a tone add a row to `types.ts`. The pages and forms render these and need
no changes.

---

## Verification

`npm run build` is the type-check and lint gate, as for the rest of the site.

Beyond that, this feature was exercised against a production build
(`npm start`) rather than only compiled:

- **23 HTTP checks** across the four invitation states (live, biodata-granted,
  expired, revoked) — greeting, personal note, referrer, CTAs, the biodata gate,
  and that a dead link leaks neither the name nor the biodata.
- **31 HTTP checks** through the admin area — wrong passphrase refused and
  granting no session, correct passphrase issuing one, a forged cookie rejected,
  generating an invitation, opening the generated link as the recipient with no
  cookies at all, and sign-out ending the session.
- **Each row action identified by its effect** against its own fresh invitation:
  delete removes the row, "new link" rotates the hash so the old link dies, and
  **revoke immediately turns the live link into the closed page**.
- **The connection form** — validation refusing a one-letter name, a malformed
  email, a missing consent box and a bogus contact method; a real submission
  storing consent and title-casing her name; the honeypot not being stored; the
  rate limiter closing the window after five; a wrong withdraw token returning
  `{ok:false}` and leaving her record untouched while her own token withdraws her.
- **36 unit checks** over the parts HTTP cannot reach: token uniqueness and
  hashing, status classification, every validator, every tone × length draft
  combination, store round-trips, partial updates not blanking untouched fields,
  responses surviving invitation deletion, concurrent writes not losing rows, and
  the session/passphrase crypto including expiry, cross-secret rejection and the
  malformed-hash case.

The test harnesses are not committed — they are shell and Node scripts that drive
a running server and a compiled copy of `src/lib`, and the repository has no test
runner to hang them off. See [Limitations](#limitations-and-remaining-work).

---

## Limitations and remaining work

**No database is provisioned.** The code is ready for one and the migration is
written, but the only Supabase project on the account belongs to a different
product (Rameelo), and choosing where these rows live — a new project, or a
schema in an existing one — is Heran's call, with billing attached. Until
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set, the file store is in use
and **nothing will persist on Vercel**. This is the one thing standing between
the feature and production.

**No automated test suite.** The repository has no test runner, and adding one
was outside what this change should decide. The verification above was done with
throwaway scripts. If a runner is wanted, `src/lib/invitations/` is pure and
dependency-free enough to test directly — `validate.ts`, `messages.ts`,
`tokens.ts`, `types.ts` and `store-file.ts` need no mocking at all.

**Rate limiting is per-instance.** State lives in the process, so on Vercel each
serverless instance counts separately and the effective ceiling is higher than
the numbers in `rate-limit.ts` suggest. It stops the ordinary cases — a stuck
submit button, a script pointed at the form, somebody walking tokens — at no
cost. The fix when it matters is Vercel KV or Upstash behind the same `check()`
signature.

**No relationship tracker exists to link to.** The brief mentions an "associated
relationship tracker record". There is no such module in this codebase, so the
connection response itself serves as the associated record and is surfaced on
both the list and the detail page. If a tracker is built later, the join column
is `marriage_connection_responses.invitation_id`.

**Drafts are templates, not AI.** There is no AI integration on this site to
reuse, so `messages.ts` is deterministic templates with a rotating variant. If
one is added, the seam is `composeMessage()`: give it the same signature and keep
these templates as the fallback for when the API is slow or down.

**Notifications are email-only and best-effort.** Resend if configured, a log
line if not. A delivery failure never fails her submission, which means a
misconfigured provider is silent apart from the server log — the response is
still safely stored and visible in the admin list.

**The admin area is single-operator.** One passphrase, no user accounts, no audit
log of who did what, because the audience is one person. If anybody else ever
needs access, this needs real accounts rather than a shared passphrase.

**Reissuing a link cannot be undone.** Only the hash is stored, so a link that
was never copied down is unrecoverable and has to be reissued — which kills the
link already sent. The UI asks before doing it and says exactly that. This is a
deliberate trade: a link recoverable from the database is a link a database leak
hands out.
