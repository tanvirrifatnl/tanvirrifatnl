/**
 * DDF -> Neon sync script.
 *
 * Mirrors Newfoundland & Labrador listings from CREA DDF into Neon Postgres.
 * Run with: npx tsx --env-file=.env scripts/ddf-sync.ts [--full]
 */

import pg from "pg";
import { ddfFetch } from "../src/lib/ddf";
import { NL_PROVINCE_FILTER } from "../src/lib/properties/query";
import { fetchUpcomingOpenHouses } from "../src/lib/ddf-sync/open-houses";
import {
  fetchChangedProperties,
  fetchReplicationMasterKeys,
} from "../src/lib/ddf-sync/replication";
import { isVisible, toRow, type ListingRow } from "../src/lib/ddf-sync/row";

type Page = {
  value?: Record<string, unknown>[];
  "@odata.nextLink"?: string;
};

const full = process.argv.includes("--full");
const OPEN_HOUSE_SYNC_SECONDS = 6 * 3600;
const MASTER_LIST_SYNC_SECONDS = 24 * 3600;
const SYNC_OVERLAP_MS = 120_000;
const DIRECT_URL =
  (process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL || "")
    .replace("channel_binding=require", "")
    .replace("sslmode=require", "sslmode=verify-full")
    .replace("-pooler.", ".");

if (!DIRECT_URL) {
  console.error("DATABASE_URL_DIRECT (or DATABASE_URL) is required");
  process.exit(1);
}

const COLS = [
  "listing_key",
  "city",
  "city_lc",
  "postal_code",
  "search_text",
  "list_price",
  "lease_amount",
  "listing_type",
  "beds",
  "baths",
  "sqft",
  "property_sub_type",
  "common_interest",
  "waterfront",
  "has_pool",
  "has_fireplace",
  "has_basement",
  "entry_ts",
  "modified_ts",
  "modified_raw",
  "photos_change_ts",
  "photos_change_raw",
  "office_key",
  "card",
  "detail",
  // NEW COLUMNS
  "latitude",
  "longitude",
  "standard_status",
  "full_record",
] as const;

const JSONB = new Set(["card", "detail", "full_record"]);

async function getState(db: pg.Client, name: string) {
  const r = await db.query("select value from sync_state where name=$1", [name]);
  return r.rows[0]?.value as string | undefined;
}

async function setState(
  db: pg.Client,
  name: string,
  value: string,
): Promise<void> {
  await db.query(
    `insert into sync_state(name,value) values($1,$2)
     on conflict(name) do update set value=excluded.value, updated_at=now()`,
    [name, value],
  );
}

async function isDueEvery(
  db: pg.Client,
  name: string,
  seconds: number,
): Promise<boolean> {
  const last = await getState(db, name);
  if (!last) return true;
  const lastAt = Date.parse(last);
  return !Number.isFinite(lastAt) || Date.now() - lastAt >= seconds * 1000;
}

async function upsert(db: pg.Client, rows: ListingRow[]): Promise<number> {
  const params: unknown[] = [];
  const tuples = rows.map((r) =>
    "(" +
    COLS.map((c) => {
      params.push((r as Record<string, unknown>)[c]);
      return `$${params.length}${JSONB.has(c) ? "::jsonb" : ""}`;
    }).join(",") +
    ")",
  );
  const sets = COLS.filter((c) => c !== "listing_key")
    .map((c) => `${c}=excluded.${c}`)
    .join(",");
  const result = await db.query(
    `insert into listings (${COLS.join(",")}) values ${tuples.join(",")}
     on conflict (listing_key) do update set ${sets}, synced_at=now()
     where listings.modified_ts < excluded.modified_ts
       or listings.photos_change_ts is distinct from excluded.photos_change_ts`,
    params,
  );
  return result.rowCount ?? 0;
}

function pageItems(page: Page, endpoint: string): Record<string, unknown>[] {
  if (!Array.isArray(page.value)) {
    throw new Error(`DDF response for ${endpoint} did not contain a value array.`);
  }
  return page.value;
}

async function savePropertyRecords(
  db: pg.Client,
  items: Record<string, unknown>[],
): Promise<number> {
  let changed = 0;
  for (let i = 0; i < items.length; i += 100) {
    const batch = items.slice(i, i + 100);
    const keep = batch.filter(isVisible).map(toRow);
    const drop = batch
      .filter((item) => !isVisible(item))
      .map((item) => {
        if (typeof item.ListingKey !== "string" || !item.ListingKey) {
          throw new Error("DDF returned a property without a ListingKey.");
        }
        return item.ListingKey;
      });
    if (keep.length) changed += await upsert(db, keep);
    if (drop.length) {
      const result = await db.query(
        "delete from listings where listing_key = any($1)",
        [drop],
      );
      changed += result.rowCount ?? 0;
    }
  }
  return changed;
}

function sinceWithOverlap(watermark: string): string {
  const timestamp = Date.parse(watermark);
  if (!Number.isFinite(timestamp)) {
    throw new Error(`Invalid DDF sync watermark: ${watermark}`);
  }
  return new Date(Math.max(0, timestamp - SYNC_OVERLAP_MS)).toISOString();
}

async function runFullLoad(db: pg.Client): Promise<number> {
  const startedAt = new Date().toISOString();
  let url: string | undefined =
    "/Property?" +
    new URLSearchParams({
      $filter: NL_PROVINCE_FILTER,
      $orderby: "ListingKey asc",
      $top: "100",
    });
  let total = 0;
  let changed = 0;

  while (url) {
    const page: Page = await ddfFetch<Page>(url);
    const items = pageItems(page, url);
    changed += await savePropertyRecords(db, items);
    total += items.length;
    url = page["@odata.nextLink"];
  }

  await setState(db, "replication_wm", startedAt);
  await setState(db, "photos_wm", startedAt);
  console.log(`initial load: ${total} fetched, ${changed} rows changed`);
  return changed;
}

async function runIncremental(db: pg.Client): Promise<number> {
  const propertyWm = await getState(db, "replication_wm");
  if (full || !propertyWm) return runFullLoad(db);

  const photosWm = (await getState(db, "photos_wm")) ?? propertyWm;
  const startedAt = new Date().toISOString();
  const result = await fetchChangedProperties(
    sinceWithOverlap(propertyWm),
    sinceWithOverlap(photosWm),
  );
  const changed = await savePropertyRecords(db, result.properties);

  // Commit both watermarks only after all delta and detail requests and writes succeed.
  await setState(db, "replication_wm", startedAt);
  await setState(db, "photos_wm", startedAt);
  console.log(
    `incremental: ${result.replicationKeyCount} replication keys, ${result.photoKeyCount} photo keys, ${result.properties.length} details fetched, ${changed} rows changed`,
  );
  return changed;
}

async function runKeyPass(db: pg.Client): Promise<number> {
  const live = await fetchReplicationMasterKeys();

  const { rows } = await db.query("select listing_key from listings");
  const stored = rows.map((r) => r.listing_key as string);
  const gone = stored.filter((k) => !live.has(k));

  if (stored.length > 0 && live.size === 0) {
    throw new Error("replication master list is empty; refusing to delete listings");
  }
  if (stored.length > 20 && live.size < stored.length * 0.7) {
    throw new Error(
      `key pass looks truncated (${live.size} live vs ${stored.length} stored); refusing to delete`,
    );
  }
  const removed = gone.length
    ? await db.query("delete from listings where listing_key = any($1)", [gone])
    : null;
  const removedCount = removed?.rowCount ?? 0;
  console.log(`key pass: removed ${removedCount}, live ${live.size}`);
  return removedCount;
}

async function syncOpenHouses(db: pg.Client): Promise<number> {
  const { rows } = await db.query("select listing_key from listings");
  const listingKeys = rows.map((row) => String(row.listing_key));
  const ohByKey = await fetchUpcomingOpenHouses(listingKeys);
  const entries = [...ohByKey.entries()];

  const updated = entries.length
    ? await db.query(
        `update listings as l
         set next_open_house = data.value::jsonb
         from unnest($1::text[], $2::text[]) as data(listing_key, value)
         where l.listing_key = data.listing_key
           and l.next_open_house is distinct from data.value::jsonb`,
        [
          entries.map(([key]) => key),
          entries.map(([, openHouse]) => JSON.stringify(openHouse)),
        ],
      )
    : null;
  const cleared = await db.query(
    `update listings set next_open_house = null
     where next_open_house is not null
       and not (listing_key = any($1::text[]))`,
    [entries.map(([key]) => key)],
  );
  const changed = (updated?.rowCount ?? 0) + (cleared.rowCount ?? 0);
  console.log(`open houses: ${entries.length} found, ${changed} rows changed`);
  return changed;
}

async function syncOffices(db: pg.Client): Promise<number> {
  const { rows } = await db.query(
    `select distinct l.office_key from listings l
     left join offices o on o.office_key = l.office_key
     where l.office_key is not null
       and (o.office_key is null or o.fetched_at < now() - interval '7 days')`,
  );
  const keys = rows.map((r) => r.office_key as string);
  if (!keys.length) return 0;

  const { fetchOfficeNames } = await import("../src/lib/ddf");
  const names = await fetchOfficeNames(keys);
  for (const [k, name] of names) {
    await db.query(
      `insert into offices(office_key,name) values($1,$2)
       on conflict(office_key) do update set name=excluded.name, fetched_at=now()`,
      [k, name],
    );
  }
  console.log(`offices: ${names.size} synced`);
  return names.size;
}

async function revalidateSite(): Promise<void> {
  if (!process.env.REVALIDATE_URL) {
    console.warn("REVALIDATE_URL is not configured; cache will expire by TTL");
    return;
  }
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) throw new Error("REVALIDATE_SECRET is required when revalidating.");

  const url = new URL(process.env.REVALIDATE_URL);
  url.searchParams.set("secret", secret);
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ tags: ["listings"] }),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(
      `Listing cache revalidation failed (${response.status})${detail ? `: ${detail}` : ""}`,
    );
  }
}

async function main() {
  const db = new pg.Client({
    connectionString: DIRECT_URL,
    ssl: { rejectUnauthorized: false },
  });
  await db.connect();

  const { rows } = await db.query("select pg_try_advisory_lock(727201) as ok");
  if (!rows[0].ok) {
    console.log("another sync is running");
    await db.end();
    return;
  }

  try {
    let changed = await runIncremental(db);
    if (full || (await isDueEvery(db, "key_pass", MASTER_LIST_SYNC_SECONDS))) {
      changed += await runKeyPass(db);
      await setState(db, "key_pass", new Date().toISOString());
    }
    if (full || (await isDueEvery(db, "open_house_sync", OPEN_HOUSE_SYNC_SECONDS))) {
      changed += await syncOpenHouses(db);
      await setState(db, "open_house_sync", new Date().toISOString());
    }
    changed += await syncOffices(db);

    if (changed > 0 || full) {
      await setState(db, "revalidate_pending", "true");
    }
    if ((await getState(db, "revalidate_pending")) === "true") {
      await revalidateSite();
      await setState(db, "revalidate_pending", "false");
    }
  } finally {
    await db.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
