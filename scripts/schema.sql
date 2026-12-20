-- DDF -> Neon mirror schema.
-- Run once against the direct (non-pooler) Neon URL:
--   psql "$DATABASE_URL_DIRECT" -f scripts/schema.sql
--
-- Safe to re-run: every statement is idempotent.

create extension if not exists pg_trgm;

create table if not exists listings (
  listing_key       text primary key,
  city              text,
  city_lc           text,
  postal_code       text,
  -- Lowercase haystack for the public search box. A hidden street address is
  -- never included; see src/lib/ddf-sync/row.ts.
  search_text       text not null default '',
  list_price        numeric,
  lease_amount      numeric,
  listing_type      text not null,              -- 'for_sale' | 'for_rent'
  beds              int,
  baths             int,
  sqft              int,                        -- already converted to sq ft
  property_sub_type text,
  common_interest   text,
  waterfront        boolean not null default false,
  has_pool          boolean not null default false,
  has_fireplace     boolean not null default false,
  has_basement      boolean not null default false,
  entry_ts          timestamptz,
  modified_ts       timestamptz not null,
  modified_raw      text not null,              -- exact DDF string
  photos_change_ts  timestamptz,
  photos_change_raw text,
  office_key        text,
  card              jsonb not null,             -- toDDFCard(raw), display-ready
  detail            jsonb not null,             -- raw record with trimmed Media

  -- NEW COLUMNS FOR FULL SYNC & MAPS
  latitude          double precision,
  longitude         double precision,
  standard_status   text,
  full_record       jsonb,

  next_open_house   text,                       -- JSON string {date,start,end} or null
  synced_at         timestamptz not null default now()
);

-- Idempotent ALTERs for existing databases that already have the table
alter table listings add column if not exists latitude double precision;
alter table listings add column if not exists longitude double precision;
alter table listings add column if not exists standard_status text;
alter table listings add column if not exists full_record jsonb;

-- The live API never returns photos-change as a scalar on every record, and
-- older rows may predate the field, so keep it nullable.

create index if not exists listings_newest    on listings (entry_ts desc nulls last, listing_key);
create index if not exists listings_price     on listings (list_price, listing_key);
create index if not exists listings_lease     on listings (lease_amount, listing_key);
create index if not exists listings_city_lc   on listings (city_lc);
create index if not exists listings_city_trgm on listings using gin (city_lc gin_trgm_ops);
create index if not exists listings_search    on listings using gin (search_text gin_trgm_ops);

-- NEW INDEXES FOR MAP & FILTERING
create index if not exists listings_status    on listings (standard_status);
create index if not exists listings_geo       on listings (latitude, longitude);

create table if not exists offices (
  office_key text primary key,
  name       text not null,
  fetched_at timestamptz not null default now()
);

create table if not exists sync_state (
  name       text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);

-- Useful after the first load:
--   analyze listings;
--   select pg_size_pretty(pg_total_relation_size('listings'));
