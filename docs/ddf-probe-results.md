# DDF → Neon migration — Phase 0 probe results

Date: 2026-11-02
Probe scripts: `scripts/ddf-probe.ts`, `scripts/ddf-probe-fields.ts`, `scripts/ddf-probe-fields2.ts`
Run with: `npx tsx --env-file=.env scripts/ddf-probe.ts`

---

## 1. Repository reconnaissance

| Item | Finding |
|---|---|
| Next.js | **16.4.3** (App Router, React 19.3.1) |
| CMS / DB layer | Payload **3.92.1** with `@payloadcms/db-postgres` (Drizzle internally, but no app-facing Drizzle schema for custom tables) |
| Postgres client | `pg` 8.23.1 (now a direct dependency), `@neondatabase/serverless` 1.2.0 (added) |
| Script runner | `tsx` 4.23.15 (dev dependency), path alias `@/* → src/*` |
| Package manager | pnpm 11.5.2 (README documents pnpm; a `package-lock.json` also exists) |
| Deployment hints | README says Vercel + `preferredRegion: 'sin1'`, but **no `preferredRegion` exists in the current source** — Vercel's default region applies |
| Neon project | `ep-raspy-poetry-b4dq6rya` in **us-east-2 (Ohio)**, database `neondb`, ~12 MB used |
| Existing backfill script | **None found** (no `scripts/` directory before this work) |
| DDF code | `src/lib/ddf.ts` (live API, `unstable_cache`) |
| Existing revalidate endpoint | `POST /api/revalidate?secret=…` with body `{ paths, tags }`; uses `revalidateTag(tag, { expire: 0 })` |

### Callers of the DDF layer

| Caller | Uses |
|---|---|
| `src/lib/properties/fetchPropertyPage.ts` | `getDDFProperties` |
| `src/lib/properties/getLatestProperties.ts` | `getDDFProperties` |
| `src/lib/properties/getPropertyById.ts` | `getDDFProperty` |
| `src/app/(frontend)/properties/[propertyID]/page.tsx` | `getDDFProperty`, `ddfMedia`, `ddfDetailSections` |
| `src/app/api/profile/route.ts` | `getDDFProperty` |
| `src/app/api/cron/warm-ddf/route.ts` | `getDDFProperties` |
| `src/app/api/properties/route.ts` | `fetchPropertyPage` |

### Environment findings

- `DATABASE_URL` is already a **Neon pooled** URL (`…-pooler.c-6.us-east-2.aws.neon.tech`).
- `DATABASE_URL_UNPOOLED` **incorrectly points at the `-pooler` host**. The real direct host is
  `ep-raspy-poetry-b4dq6rya.c-6.us-east-2.aws.neon.tech` (drop `-pooler`).
- The URLs contain `channel_binding=require`. **node-postgres hangs on this parameter**;
  the sync script strips it before connecting. (`psql` handles it; `pg` does not.)
- Add `DATABASE_URL_DIRECT` for the sync job and keep `DATABASE_URL` (pooled) for the app.
- DDF credentials are present in the local `.env`.

### Compliance observations

- `Powered by REALTOR.ca` badge exists on the **detail** page
  (`src/components/frontend/section/DDF/PropertyDetail/index.tsx`).
- No per-listing "Email the REALTOR" form / Lead API integration was found.
- DDF analytics event reporting is not implemented.

---

## 2. Live API probe results

All calls returned HTTP 200 unless noted. Timings are from one run on the local machine.

These authenticated probes predate the DDF Portal change that selected
Newfoundland & Labrador in the feed's Province filter. A post-change API probe
has not yet confirmed that the API credentials used by the sync are tied to
that filtered destination. Therefore, the 126,331-record replication result
below describes the previous unfiltered feed and is not an estimate of the
filtered feed's response size.

| # | Probe | Result |
|---|---|---|
| 1 | `GET /Property?$top=1&$count=true&$filter=StateOrProvince eq 'Newfoundland & Labrador'` | **NL count = 3,380–3,381** (varies by minute) |
| 2 | `GET /Property?$top=3&$orderby=ModificationTimestamp asc&$filter=…NL… and ModificationTimestamp gt <30d>` | **Works.** Returned records ordered by modification time. |
| 3 | Same, `$top=100`, no `$select` (full records) | **~629 KB / 3.8–10.7 s per 100 records.** Initial load ≈ 34 pages ≈ 2–6 min. |
| 4a | `/Property/PropertyReplication()?$top=5` | **400** — `Query option 'Top' is not allowed.` |
| 4b | `/Property/PropertyReplication()?$filter=ModificationTimestamp gt <30d>` | **Works but unusable:** 126,331 records, **9.6 MB**, **121 s**, **no `@odata.nextLink`** (no paging). |
| 4c | Replication + `StateOrProvince` filter | **400** — `PropertyIdentifier` has no `StateOrProvince`. |
| 5 | `/Property('KEY')` and `/Property/KEY` | Both work, same payload (~8.4 KB). Existing quoted form kept. |
| 6a | `/OpenHouse?$top=5` | Works. Fields: `OpenHouseKey, ListingKey, ListingId, OpenHouseDate, OpenHouseStartTime, OpenHouseEndTime, OpenHouseStatus, OpenHouseType, OpenHouseRemarks, LivestreamOpenHouseURL`. |
| 6b | `OpenHouseDate ge <today>` | **Works** (date filter, no time). |
| 6c | `ModificationTimestamp gt …` on OpenHouse | **400** — field does not exist on `OpenHouse`. |
| 6d | `OpenHouseDate ge today and le today+365d` | Works. **6,626 future open houses nationally.** |
| 7a | `/Office?$top=2` | Works. |
| 7b | `/Office/OfficeReplication()?$filter=OfficeKey eq '19'` | Works without `$top`; `$top` is rejected. |
| 8 | 100 NL records without display filter | `StandardStatus` = `Active` for all; `InternetEntireListingDisplayYN=false`: **0**; `InternetAddressDisplayYN=false`: **0**. |
| 9 | `StateOrProvince eq 'Newfoundland and Labrador'` | **400** — invalid enum constant. Only `'Newfoundland & Labrador'` is valid. |
| 9b | `startswith(StateOrProvince,'Newfoundland')` | **400** — no matching signature. |
| 10 | `$filter=StandardStatus eq 'Active'` | **400** — not filterable (confirmed). |
| 11 | `$select=BathroomsTotalDecimal` / `$select=PropertyType` | **400** — properties do not exist (confirmed). |
| 12 | Media projection | `MediaKey` is a **string**; `Media/ModificationTimestamp`, `Media/MediaURL`, `Media/Order`, `Media/PreferredPhotoYN`, `Media/MediaCategory`, `Media/LongDescription` are valid. `Media/ShortDescription` **does not exist**. |
| 13 | NL hidden listings | **0** at probe time. |
| 14 | `PhotosChangeTimestamp`, `PhotosCount` | Exist on `Property`. |
| 15 | `Media/any(m: m/ModificationTimestamp gt …)` | **Works.** |
| 16 | NL changes in last 30 d: `ModificationTimestamp gt X or PhotosChangeTimestamp gt X` | **1,456** (vs 973 photo-only changes in the same window). |
| 17 | NL records from epoch (`ModificationTimestamp gt 1970…`) | **3,380** — simple full page works. |
| 18 | Key-pass query (`$select=ListingKey,StandardStatus,InternetEntireListingDisplayYN`, NL, `$orderby=ListingKey asc`) | Works, 100/page, has `nextLink`. |
| 19 | `$top` above 100 | **400** — hard cap is 100. |

### Corrections to the guide

1. **`PhotoChangeTimestamp` does not exist.** The real field is
   **`PhotosChangeTimestamp`**. In the 30-day probe, 973 of 1,456 NL changes
   were photo-only. The replication entity tracks `ModificationTimestamp`, so
   the sync separately queries `/Property` for `PhotosChangeTimestamp` updates.
2. **Replication is scoped by the DDF destination, not a province filter on the replication entity.** The old probe used an unfiltered feed and returned ~126k keys / 9.6 MB / 2 min for 30 days. The destination's Province filter has since been set to Newfoundland & Labrador in the portal, and the sync now uses the official replication workflow. The endpoint still rejects `$top` and does not provide `@odata.nextLink` in the old probe, so the first post-change run must be monitored for response size and completion.
3. **OpenHouse has no modification timestamp.** Use `OpenHouseDate` filters. No province field exists either, so fetch by date window and intersect with stored NL keys.
4. **`Media/ShortDescription` is not a field.** Alt text comes from `LongDescription` (already supported by `ddfMedia`'s fallback).
5. **Province enum is exact.** Use `Newfoundland & Labrador` (with `&`); the spelled-out "and" is rejected.
6. **Neon URL details:** strip `channel_binding` for `pg`; use a direct (non-`-pooler`) host for advisory locks.

---

## 3. Decision

| Decision | Choice |
|---|---|
| Strategy | Initial `/Property` detail load; incremental `PropertyReplication()` plus bounded details fetch |
| Incremental filter | `PropertyReplication()` by `ModificationTimestamp`; `/Property` photo-key query by `PhotosChangeTimestamp` |
| Initial load | `--full`, paginated `/Property`, with watermarks committed after completion |
| Deletion detection | Daily `PropertyReplication()` master list, scoped by the DDF destination |
| Open houses | Query in batches of mirrored NL listing keys; scheduled every six hours |
| Offices | Existing `fetchOfficeNames` batching |
| NL volume | ~3,380 rows — far below the 10,000 paging ceiling and Neon free-tier limits |

Estimated storage: 8.4 KB raw detail + ~1 KB card per listing ≈ **30–40 MB** for 3,380 rows, plus indexes. Well under 0.5 GB.

### Current implementation note

The sync now follows the DDF guide's replication workflow. It relies on the
portal's Province filter to scope replication and master-list responses, while
retaining explicit Newfoundland & Labrador filters on property-detail and
photo-change queries. The post-portal-change response has not yet been
authenticated and measured; do not treat the old unfiltered probe as
verification of the new destination scope.
