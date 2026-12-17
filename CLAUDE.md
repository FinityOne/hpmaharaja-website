# CLAUDE.md

Personal site for Heran Patel ("HP Maharaja"). Next.js 15 App Router + React 19
+ Tailwind 3, deployed on Vercel. Ported from a Django app; `old-site/` and
`.venv/` are dead weight kept for reference — never edit or deploy them.

## Commands

```bash
npm install
npm run dev            # http://localhost:3000
npm run build          # production build; this is the type-check + lint gate
npm start
npm run admin:password # prints ADMIN_PASSWORD_HASH + ADMIN_SESSION_SECRET
```

There are no tests. `npm run build` is the only verification — run it before
claiming a change works. For anything touching the invitation system, build is
not enough: the token, session and authorization paths only behave correctly
against a real server, so run `npm start` and exercise them.

## Where things live

- `src/app/*/page.tsx` — one directory per route. Routes: `/`, `/about`,
  `/achievements`, `/articles`, `/articles/[slug]`, `/community`, `/contact`,
  `/hiring`, `/media`, `/merch`, `/tour`, `/ventures`, `/ventures/[slug]`,
  `/terms`, `/privacy`.
- `src/app/layout.tsx` — head metadata, nav, footer, sitewide JSON-LD.
- `src/app/globals.css` — design tokens plus the ported component classes.
- `src/components/` — `Navbar`, `PageHeader`, `PageNav`, `Figure`,
  `SectionArt`, `RevealOnScroll`, `JsonLd`, `LegalPage`, `LostAndFound`,
  and `hero/` (the animated home hero).
- `src/lib/` — **all content lives here, not in the pages**: `ventures.ts`,
  `tour.ts`, `achievements.ts`, `hero.ts`, `artwork.ts`, `articles.ts`
  (markdown pipeline), `seo.ts`, `site.ts`.
- `src/middleware.ts` — the `/admin` gate, plus the `noindex` / `no-store`
  headers on every private route. See the invitation system below.
- `content/articles/*.md` — markdown + YAML frontmatter; `src/lib/articles.ts`
  documents the frontmatter keys.
- `src/app/robots.ts`, `sitemap.ts`, `llms.txt/`, `llms-full.txt/`, `ai.txt/` —
  generated discoverability surfaces.

## Conventions that matter

**Content is data.** To add a venture, tour stop, achievement, hero facet or
image, edit the matching file in `src/lib/` — pages render the lists and need
no changes. Each of those files opens with an editing note; read it first.

**Images.** Every image slot is declared in `src/lib/artwork.ts` and rendered by
`Figure`, which falls back to vector art in `SectionArt.tsx` until a `src` is
set. Always write a real `alt`.

**New component CSS goes inside `@layer components`** in `globals.css`. Outside
the layer it beats Tailwind utilities of equal specificity, which previously
left `.btn` visible where `hidden` was applied. Non-negotiable.

**Server-first.** Only `Navbar`, `RevealOnScroll` and the hero pieces are
client components. Hero copy is rendered into the HTML server-side so the page
reads fully without JS — keep it that way; crawlers and AI agents are a primary
audience here.

**SEO is load-bearing.** `src/lib/seo.ts` holds the canonical origin
(`NEXT_PUBLIC_SITE_URL`, default `https://hpmaharaja.com`), identity strings and
the AI crawler allowlist. Adding a route means adding it to `sitemap.ts` and the
`llms*.txt` routes. JSON-LD asserting the Heran Patel / HP Maharaja identity is
deliberate.

**…except the private routes, which must stay out of all of that.**
`/marriage/invite/*`, `/marriage/connect*` and `/admin/*` are deliberately absent
from `sitemap.ts` and the `llms*.txt` routes, disallowed in `robots.ts`, and
served `noindex` + `no-store` by `src/middleware.ts`. The invitation pages also
publish no Open Graph or Twitter card on purpose, so a private link pasted into
a group chat unfurls as a bare URL rather than as a card with his portrait. Do
not "fix" any of this by adding them to the discoverability surfaces.

## The marriage invitation system

Per-person introduction links alongside the public `/marriage` biodata. Full
write-up — schema, routes, environment variables, security and privacy
reasoning, limitations — is in **`docs/marriage-invitations.md`**. Read it before
changing anything under `src/lib/invitations/`.

The load-bearing rules:

- **Tokens are stored only as `sha256(token)`.** A link cannot be recovered, only
  reissued. The URL carries the token and nothing else — no name, no handle, no
  source. `src/lib/invitations/links.ts` is the only place that builds one.
- **Authorization is centralised** in `src/lib/invitations/access.ts`. Pages never
  read the store or compare dates themselves.
- **Expired, revoked and never-existed render identically and answer 200.**
  Different wording or status codes per case would be an enumeration oracle.
- **Every `"use server"` export in `/admin` calls `assertAdmin()` first.** A
  server action is a public endpoint whose id ships in the client bundle;
  middleware guards navigation, not that. Both layers are deliberate.
- **Persistence goes through the `InvitationStore` interface.** The file store is
  development only and does not persist on Vercel; production needs
  `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` and the migration applied.
- **Both tables have RLS on with no policies.** Only the service-role key gets in.
  Do not add a policy "so the client can read it".
- **No tracking, ever.** No open tracking, pixels, fingerprinting, view counts or
  location data. "Sent" is a manual tick by Heran. If a feature request needs to
  know whether she opened the link, the answer is no.
- **Nothing sends messages.** The composer copies text to the clipboard; Heran
  sends every introduction himself. No social APIs, no scheduling.
- **Invitation copy is data too** — `content.ts` for the pages, `messages.ts` for
  the drafts, `types.ts` for the types and tones.

**Dates are ISO strings compared as strings** (`src/lib/tour.ts`) to avoid
timezone drift. `/`, `/tour` and `/achievements` set `revalidate = 86400`
because they label events played/upcoming against the current date.

**Melux Events was removed on purpose.** Do not re-add it.

## Open TODOs (Heran's to fill, not to invent)

- `RESUME_URL` / `LINKEDIN_URL` in `src/lib/site.ts` are empty; the matching
  buttons stay hidden until set.
- `src/lib/achievements.ts` is missing awards, press, speaking slots and
  founding years — only Heran can confirm those. Never fabricate entries.
- `public/images/articles/hp-hustle-article-1.JPG` (7.6MB) and
  `public/images/base/header-bg.jpg` (4.7MB) are unoptimized and want
  compressing; see the note in `src/lib/artwork.ts`.
- **The invitation system has no database yet.** The migration is written and
  the code is ready, but `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` are unset,
  so it falls back to a local file store that does not persist on Vercel.
  Choosing where those rows live is Heran's call. Until then `/admin/marriage/
  invitations` shows a banner saying so. See `docs/marriage-invitations.md`.
