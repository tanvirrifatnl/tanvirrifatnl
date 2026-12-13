# SJ Real Estate

Real estate website built with [Payload CMS](https://payloadcms.com) 3.85 + [Next.js](https://nextjs.org) 16 (App Router).

**Stack:** Payload v3 · Next.js 16 · Postgres (Supabase) · Cloudflare R2 · next-auth v5

---

## Getting started

```bash
pnpm install
pnpm dev
```

Visit `http://localhost:3000` for the frontend, and `http://localhost:3000/admin` for the Payload admin panel.

### Required env vars

Copy `.env.example` (if it exists) or create a `.env` with:

```env
# Database (use direct URL for local dev, pooler URL for Vercel)
DATABASE_URL=postgresql://…

# Payload
PAYLOAD_SECRET=your_secret

# Auth (next-auth v5)
AUTH_SECRET=…
AUTH_URL=http://localhost:3000
AUTH_GOOGLE_ID=…
AUTH_GOOGLE_SECRET=…

# REALTOR.ca DDF (server-only; never use NEXT_PUBLIC_ prefixes)
DDF_CLIENT_ID=…
DDF_CLIENT_SECRET=…

# S3 / Cloudflare R2
R2_ENDPOINT=…
R2_ACCESS_KEY_ID=…
R2_SECRET_ACCESS_KEY=…
R2_BUCKET_MEDIA=…
R2_BUCKET_CLIENT_AVATAR=…
R2_PUBLIC_DOMAIN_MEDIA=…
R2_PUBLIC_DOMAIN_CLIENT_AVATAR=…

# Revalidation (ISR cache purging)
REVALIDATION_SECRET=make_a_long_random_string
NEXT_PUBLIC_SERVER_URL=http://localhost:3000
```

For Google sign-in, configure a Web application OAuth client. Set
`AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` as server-side environment variables.
If `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set, it must exactly match
`AUTH_GOOGLE_ID`; the app rejects mismatched IDs. In Google Cloud Console, add
each deployment domain and `http://localhost:3000` as authorized JavaScript
origins, and add `https://<your-domain>/api/auth/callback/google` plus
`http://localhost:3000/api/auth/callback/google` as authorized redirect URIs.
Never expose `AUTH_GOOGLE_SECRET` with a `NEXT_PUBLIC_` prefix.

Google One Tap ID tokens are verified server-side with Google's Auth Library.
Automatic email-based linking and account creation require a verified Gmail
address or a verified Google Workspace account with a hosted-domain claim.
Existing Google links continue to use Google's stable account subject.
In production, apply distributed or edge rate limiting to
`/api/auth/callback/google-one-tap`; an in-memory limiter is not reliable across
serverless instances.

The DDF credentials are read only by `src/lib/ddf.ts` on the server. The server
uses them with CREA's client-credentials OAuth flow to obtain an access token,
then calls the REALTOR.ca DDF API. Set the values in your local `.env` for
development and in your hosting provider's environment-variable settings for
deployment. Do not commit the real credentials or expose them to browser code.
Public listing searches use the Newfoundland & Labrador listing mirror in
Neon when `LISTINGS_SOURCE=db`; the sync job refreshes that data from DDF.
The Properties page's St. John's, Mount Pearl, Paradise, and CBS city counts,
sale/rent, property-type, and upcoming-open-house counts come from that same
mirror and are refreshed by listing sync. Counts represent the full current NL
inventory rather than narrowing with other selected filters. Recommended
ordering keeps every city in the results, ranks
St. John's first, then two-apartment/multi-family, single-family, and other
property types; newest listings break ties. Saved properties continue to
reference their DDF `ListingKey`.

---

## Available scripts

| Script | Description |
|---|---|
| `pnpm dev` | Start dev server |
| `pnpm build` | Production build |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint |
| `pnpm payload` | Run Payload CLI commands |
| `pnpm generate:types` | Regenerate `payload-types.ts` |
| `pnpm generate:importmap` | Regenerate admin import map |
| `pnpm test` | Run all tests |
| `pnpm test:int` | Run Vitest integration tests |
| `pnpm test:e2e` | Run Playwright e2e tests |

---

## Project structure

```
src/
├── app/
│   ├── (frontend)/          # Public-facing pages (cached via ISR)
│   │   ├── layout.tsx       # Root layout (runtime, region, ISR config)
│   │   ├── page.tsx         # Homepage
│   │   ├── blogs/
│   │   ├── listing/
│   │   ├── commercial/
│   │   ├── sold-properties/
│   │   ├── about/
│   │   ├── contact/
│   │   ├── halal-financing/
│   │   ├── mortgage-calculator/
│   │   ├── profile/
│   │   ├── register/
│   │   └── login/
│   ├── (payload)/           # Payload CMS admin + API (always dynamic)
│   │   ├── admin/
│   │   └── api/
│   └── api/                 # Custom API routes (auth, contact, revalidate, warm, etc.)
├── collections/             # Payload collection configs
├── globals/                 # Payload global configs
├── components/
│   ├── frontend/            # Public-facing React components
│   └── payload/             # Admin panel custom components
├── hooks/                   # Payload hooks (slugs, revalidation)
├── lib/                     # Utilities, query helpers, transformers
├── access/                  # Role-based access control
├── fields/                  # Shared field definitions
└── utils/                   # Misc helpers
```

---

## Architecture

### Route groups

- **`(frontend)/`** — All public pages. Uses ISR (`revalidate: 3600`), `runtime: 'nodejs'`, `preferredRegion: 'sin1'`. Payload queries run server-side then the HTML is cached for 1 hour.
- **`(payload)/`** — Payload admin panel and REST/GraphQL APIs. Always dynamic (server-rendered per request).

### Caching strategy

| Page type | Behavior |
|---|---|
| Public pages (home, blogs, listings, etc.) | ISR with 1-hour revalidation. First request may be slow, subsequent requests served from cache. |
| Neon-backed DDF listings | Search, inventory counts, property details, and nearby listings use a 30-minute data cache invalidated by listing sync; personal information is cached for 1 hour. |
| Auth-gated pages (`/profile`, `/listing` with saved) | Dynamic — rendered per request due to `auth()` / `searchParams` |
| Admin panel (`/admin`, `/api`) | Dynamic — cold starts expected |

### Content revalidation

When content changes in Payload, collection hooks call `POST /api/revalidate` which purges the ISR cache for affected paths. Add `REVALIDATION_SECRET` env var to authenticate these calls.

### Database

Uses a Postgres connection pool tuned for serverless:

```ts
pool: {
  connectionString: process.env.DATABASE_URL,
  max: 1,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 5000,
}
```

Use the **pooler URL** (e.g. Supabase `:6543`) in production. Use the **direct URL** locally for migrations.

---

## Deployment (Vercel)

1. **Enable Fluid Compute** — Vercel Dashboard → Project → Settings → Functions → Fluid Compute
2. **Set Node 22** — `package.json` already sets `"node": "22.x"`, Vercel will use it
3. **Set region** — `preferredRegion: 'sin1'` is configured in the frontend layout; match this to your Postgres region
4. **Use pooler URL** — Set `DATABASE_URL` to your Supabase pooler URL (port 6543) in production

### Warm endpoint

`GET /api/warm` requires `Authorization: Bearer <CRON_SECRET>` and returns
`{ ok: true, payloadInitMs: <number> }`. Use it only for one-off diagnostics;
frequent keep-alive pings can prevent Neon from scaling to zero and consume
compute. Disable any existing uptime monitor that polls it every few minutes.

When `LISTINGS_SOURCE=db`, `/api/cron/warm-ddf` skips all warming work. Disable
its external 4–5-minute schedule as well to avoid unnecessary Vercel function
invocations. Listing caches are populated on demand and invalidated by the DDF
sync.

### Cloudflare page cache

The site can cache selected public HTML at Cloudflare's edge. Start with
`/`, `/about`, `/contact`, `/blogs`, `/blogs/*`, `/mortgage-calculator`, and
`/sold-properties/*`. Use a Cache Rule scoped to `www.tanvirrifatnl.ca`, GET/HEAD
requests, and an edge TTL aligned with the origin's ISR `Cache-Control` (about
1 hour for public pages).
Bypass `/api/*`, `/admin*`, auth/profile routes, `/listing*`, requests with
cookies or `Authorization`, and Next.js RSC/prefetch requests. Do not cache
filtered `/properties` searches yet.

Create a Cloudflare API token scoped to this zone with **Cache Purge** permission.
Set `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ZONE_ID`, and
`CLOUDFLARE_CACHE_HOST=www.tanvirrifatnl.ca` in Vercel Production environment.
The authenticated `/api/revalidate` route then purges Cloudflare URLs for CMS
path changes and the homepage/listing pages after DDF sync. The
`purge-cloudflare` GitHub workflow purges selected public pages after a
successful production deployment; add `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ZONE_ID` as GitHub Actions secrets. Run that workflow manually if
the Vercel integration does not emit a production deployment status.

Purging removes the edge copy; the next visitor refills it from Vercel. No
Cloudflare credentials are needed in browser code or the repository.

### Buyer intake Google Sheets sync

Deploy the bound Apps Script as a Web App, then set
`GOOGLE_SHEETS_WEB_APP_URL` and `GOOGLE_SHEETS_WEB_APP_SECRET`. Store the same
secret in Apps Script under **Project Settings → Script Properties** as
`WEBHOOK_SECRET`. The script must accept the canonical header-keyed JSON body
and upsert rows by `Submission ID`.

New and edited buyer intake forms sync automatically. Admins can resync one
record from its Summary page or use **Sync Google Sheet** on the collection
list to backfill all records. Schedule
`GET /api/cron/google-sheets-buyer-intake` with
`Authorization: Bearer <CRON_SECRET>` to retry pending or failed records.

---

## Monitoring cold starts

Visit `/api/warm` after a period of inactivity. The `payloadInitMs` value shows how long Payload initialization takes. Typical ranges:

- Cold: 1–5s (depends on DB region, Fluid Compute, bundle size)
- Warm: <100ms

## DDF listing sync

Run a full local listing sync with `npx tsx --env-file=.env scripts/ddf-sync.ts --full`.
Keep DDF and database credentials in environment variables or deployment
secrets; never paste credential values into this README.
