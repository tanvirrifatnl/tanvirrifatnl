import "server-only";
import { unstable_cache } from "next/cache";
import { sql } from "../db";
import {
  formatListingDate,
  formatOpenHouse,
  type DDFCard,
} from "../ddf";
import { dateKeyInTz } from "../ddf";
import {
  PAGE_SIZE,
  type PropertyFacets,
  type PropertyFilters,
} from "./query";

const TYPE_SQL: Record<Exclude<PropertyFilters["type"], "">, string> = {
  Residential:
    "l.property_sub_type in ('Single Family','Multi-family')",
  Condo: "l.common_interest = 'Condo/Strata'",
  Commercial:
    "l.property_sub_type in ('Office','Retail','Business','Industrial','Parking','Institutional - Special Purpose','Hospitality')",
  Land: "l.property_sub_type = 'Vacant Land'",
};

const normalizeCity = (city: string) => city.toLowerCase().replace(/[^a-z0-9]/g, "");
const CITY_ALIASES: Record<string, string[]> = {
  stjohns: ["stjohns", "saintjohns"],
  mountpearl: ["mountpearl"],
  paradise: ["paradise"],
  cbs: ["cbs", "conceptionbaysouth"],
  conceptionbaysouth: ["cbs", "conceptionbaysouth"],
};

const RECOMMENDED_CITY_ORDER = `case
  when regexp_replace(
    lower(btrim(coalesce(l.city_lc, l.city, ''))),
    '[^a-z0-9]',
    '',
    'g'
  ) in ('stjohns', 'saintjohns') then 0
  else 1
end`;
const RECOMMENDED_TYPE_ORDER = `case
  when regexp_replace(
    lower(coalesce(l.property_sub_type, '')),
    '[^a-z0-9]',
    '',
    'g'
  ) in (
    'multifamily',
    'twoapartment',
    '2apartment',
    'twoapartmenthouse',
    '2apartmenthouse',
    'duplex'
  ) then 0
  when lower(coalesce(l.property_sub_type, '')) = 'single family' then 1
  else 2
end`;

const like = (s: string) =>
  `%${s.toLowerCase().replace(/[\\%_]/g, (m) => "\\" + m)}%`;
const isTrue = (column: string) =>
  `lower(btrim(coalesce(${column}::text, ''))) in ('true', 't', 'yes', 'y', '1')`;

export function buildListingSql(
  filters: PropertyFilters,
  page: number,
  cityExact: boolean,
  today = dateKeyInTz(new Date()),
) {
  const p: unknown[] = [];
  const add = (v: unknown) => {
    p.push(v);
    return `$${p.length}`;
  };
  const w: string[] = [];
  const rent = filters.listingType === "for_rent";
  const sale = filters.listingType === "for_sale";

  if (filters.q) w.push(`l.search_text like ${add(like(filters.q))}`);
  if (filters.city) {
    if (cityExact) {
      w.push(`l.city_lc = ${add(filters.city.toLowerCase())}`);
    } else {
      const ph = add(like(filters.city));
      w.push(`(l.city_lc like ${ph} or lower(l.postal_code) like ${ph})`);
    }
  }
  if (filters.area) {
    const cityAliases = CITY_ALIASES[normalizeCity(filters.area)];
    if (cityAliases) {
      const placeholders = cityAliases.map(add).join(", ");
      const cityKey = `regexp_replace(
        lower(btrim(coalesce(nullif(l.city, ''), nullif(l.city_lc, ''), ''))),
        '[^a-z0-9]',
        '',
        'g'
      )`;
      w.push(`${cityKey} in (${placeholders})`);
    } else {
      const areaKey = `coalesce(
        nullif(lower(btrim(l.city_lc)), ''),
        lower(nullif(btrim(l.city), ''))
      )`;
      if (filters.area.toLowerCase() === "other areas") {
        w.push(`${areaKey} is null`);
      } else {
        w.push(`${areaKey} = ${add(filters.area.toLowerCase())}`);
      }
    }
  }
  if (filters.openHouse) {
    w.push(
      `(nullif(l.next_open_house::text, '')::jsonb)->>'date' >= ${add(today)}`,
    );
  }
  if (rent) w.push("l.lease_amount > 0");
  if (sale) w.push("l.list_price > 0");

  const priceCols = rent
    ? ["l.lease_amount"]
    : sale
      ? ["l.list_price"]
      : ["l.list_price", "l.lease_amount"];
  if (filters.minPrice !== null) {
    const ph = add(filters.minPrice);
    w.push(`(${priceCols.map((c) => `${c} >= ${ph}`).join(" or ")})`);
  }
  if (filters.maxPrice !== null) {
    const ph = add(filters.maxPrice);
    w.push(`(${priceCols.map((c) => `${c} <= ${ph}`).join(" or ")})`);
  }
  if (filters.beds !== null) w.push(`l.beds >= ${add(filters.beds)}`);
  if (filters.baths !== null) w.push(`l.baths >= ${add(filters.baths)}`);
  if (filters.type) w.push(`(${TYPE_SQL[filters.type]})`);
  if (filters.minSqft !== null) w.push(`l.sqft >= ${add(filters.minSqft)}`);
  if (filters.maxSqft !== null) w.push(`l.sqft <= ${add(filters.maxSqft)}`);
  if (filters.waterfront) w.push(isTrue("l.waterfront"));
  if (filters.hasPool) w.push(isTrue("l.has_pool"));
  if (filters.hasFireplace) w.push(isTrue("l.has_fireplace"));
  if (filters.hasBasement) w.push(isTrue("l.has_basement"));

  const price = rent ? "l.lease_amount" : "l.list_price";
  const order =
    filters.sort === "recommended"
      ? `${RECOMMENDED_CITY_ORDER}, ${RECOMMENDED_TYPE_ORDER}, l.entry_ts desc nulls last, l.listing_key asc`
      : {
          newest: "l.entry_ts desc nulls last, l.listing_key asc",
          price_asc: `${price} asc nulls last, l.listing_key asc`,
          price_desc: `${price} desc nulls last, l.listing_key asc`,
        }[filters.sort];
  const safePage = Math.max(1, Math.min(1000, page));

  const text = `select l.card, l.entry_ts,
    nullif(l.next_open_house::text, '')::jsonb as next_open_house,
    o.name as office_name
    from listings l left join offices o on o.office_key = l.office_key
    ${w.length ? "where " + w.join(" and ") : ""}
    order by ${order} limit ${PAGE_SIZE + 1} offset ${(safePage - 1) * PAGE_SIZE}`;
  return { text, params: p };
}

type Row = {
  card: DDFCard | string;
  entry_ts: string | Date | null;
  next_open_house:
    | { date: string; start?: string; end?: string }
    | null;
  office_name: string | null;
};

export function hydrate(r: Row): DDFCard {
  const today = dateKeyInTz(new Date());
  const oh = r.next_open_house;

  // Bulletproof parsing whether card is a string or already parsed object
  let cardData: any = {};
  if (typeof r.card === "string") {
    try {
      cardData = JSON.parse(r.card);
    } catch {
      cardData = {};
    }
  } else if (r.card && typeof r.card === "object") {
    cardData = r.card;
  }

  return {
    ...cardData,
    listingOffice: r.office_name ?? null,
    listingDate: r.entry_ts
      ? formatListingDate(new Date(r.entry_ts).toISOString())
      : null,
    openHouse:
      oh && oh.date >= today
        ? formatOpenHouse(oh.date, oh.start ?? "", oh.end ?? "")
        : null,
  };
}

async function listPage(
  filters: PropertyFilters,
  page: number,
  today = dateKeyInTz(new Date()),
) {
  let exact = false;
  if (filters.city) {
    const r = await sql.query(
      "select 1 from listings where city_lc = $1 limit 1",
      [filters.city.toLowerCase()],
    );
    exact = r.length > 0;
  }
  const { text, params } = buildListingSql(filters, page, exact, today);
  const rows = (await sql.query(text, params)) as Row[];
  return {
    properties: rows.slice(0, PAGE_SIZE).map(hydrate),
    hasNextPage: rows.length > PAGE_SIZE,
  };
}

export const cachedListPage = unstable_cache(
  listPage,
  ["db-listings-page-v2"], // Bumped version to bust Next.js cache
  { revalidate: 1800, tags: ["listings"] },
);

type FacetArea = { name: string; count: number | string };

function isFacetArea(value: unknown): value is FacetArea {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "count" in value &&
    (typeof value.count === "number" || typeof value.count === "string")
  );
}

type ListingFacetRow = {
  total_count: number | string;
  sale_count: number | string;
  rent_count: number | string;
  house_count: number | string;
  condo_count: number | string;
  commercial_count: number | string;
  land_count: number | string;
  open_house_count: number | string;
  areas: FacetArea[] | string;
};

async function listingFacets(today: string): Promise<PropertyFacets> {
  const rows = (await sql.query(
    `with city_aliases(normalized_city, area_key, area_name, sort_order) as (
       values
         ('stjohns', 'stjohns', 'St. John''s', 1),
         ('saintjohns', 'stjohns', 'St. John''s', 1),
         ('mountpearl', 'mountpearl', 'Mount Pearl', 2),
         ('paradise', 'paradise', 'Paradise', 3),
         ('cbs', 'cbs', 'CBS', 4),
         ('conceptionbaysouth', 'cbs', 'CBS', 4)
     ),
     inventory as (
       select
         city_aliases.area_key,
         city_aliases.area_name,
         city_aliases.sort_order,
         l.list_price,
         l.lease_amount,
         l.property_sub_type,
         l.common_interest,
         l.next_open_house
       from listings l
       left join city_aliases on city_aliases.normalized_city = regexp_replace(
         lower(btrim(coalesce(nullif(l.city, ''), nullif(l.city_lc, ''), ''))),
         '[^a-z0-9]',
         '',
         'g'
       )
     ),
     grouped as (
       select
         grouping(inventory.area_key) as is_total,
         inventory.area_key,
         min(inventory.area_name) as area_name,
         min(inventory.sort_order) as sort_order,
         count(*)::int as listing_count,
         count(*) filter (where list_price > 0)::int as sale_count,
         count(*) filter (where lease_amount > 0)::int as rent_count,
         count(*) filter (
           where property_sub_type in ('Single Family','Multi-family')
         )::int as house_count,
         count(*) filter (
           where common_interest = 'Condo/Strata'
         )::int as condo_count,
         count(*) filter (
           where property_sub_type in ('Office','Retail','Business','Industrial','Parking','Institutional - Special Purpose','Hospitality')
         )::int as commercial_count,
         count(*) filter (
           where property_sub_type = 'Vacant Land'
         )::int as land_count,
         count(*) filter (
           where (nullif(next_open_house::text, '')::jsonb)->>'date' >= $1
         )::int as open_house_count
       from inventory
       group by grouping sets ((inventory.area_key), ())
     ),
     totals as (
       select
         listing_count as total_count,
         sale_count,
         rent_count,
         house_count,
         condo_count,
         commercial_count,
         land_count,
         open_house_count
       from grouped
       where is_total = 1
     ),
     areas as (
       select coalesce(
         json_agg(
           json_build_object(
             'name', area_name,
             'count', listing_count
           )
           order by sort_order asc
         ),
         '[]'::json
       ) as items
       from grouped
       where is_total = 0 and area_key is not null
     )
     select totals.*, areas.items as areas
     from totals cross join areas`,
    [today],
  )) as ListingFacetRow[];

  const row = rows[0];
  if (!row) throw new Error("Listing facet query returned no result.");

  let rawAreas: unknown = row.areas;
  if (typeof rawAreas === "string") rawAreas = JSON.parse(rawAreas) as unknown;
  if (!Array.isArray(rawAreas)) {
    throw new Error("Listing facet query returned invalid area counts.");
  }
  const areas = rawAreas.filter(isFacetArea);
  if (areas.length !== rawAreas.length) {
    throw new Error("Listing facet query returned invalid area counts.");
  }

  return {
    total: Number(row.total_count),
    forSale: Number(row.sale_count),
    forRent: Number(row.rent_count),
    house: Number(row.house_count),
    condo: Number(row.condo_count),
    commercial: Number(row.commercial_count),
    land: Number(row.land_count),
    openHouses: Number(row.open_house_count),
    areas: areas.map((area) => ({
      name: area.name,
      count: Number(area.count),
    })),
  };
}

const cachedListingFacets = unstable_cache(
  listingFacets,
  ["db-listing-facets-v2"],
  { revalidate: 1800, tags: ["listings"] },
);

export function getListingFacets() {
  return cachedListingFacets(dateKeyInTz(new Date()));
}

export async function getListing(key: string) {
  const r = (await sql.query(
    `select l.card, l.detail, l.entry_ts,
       nullif(l.next_open_house::text, '')::jsonb as next_open_house,
       o.name as office_name
     from listings l left join offices o on o.office_key = l.office_key where l.listing_key = $1`,
    [key],
  )) as (Row & { detail: Record<string, unknown> | string })[];

  if (!r[0]) throw new Error("DDF listing is not available for public display.");

  // Bulletproof parsing for detail JSON
  let detailData: any = {};
  if (typeof r[0].detail === "string") {
    try {
      detailData = JSON.parse(r[0].detail);
    } catch {
      detailData = {};
    }
  } else if (r[0].detail && typeof r[0].detail === "object") {
    detailData = r[0].detail;
  }

  return { raw: detailData, card: hydrate(r[0]) };
}

export const cachedGetListing = unstable_cache(
  getListing,
  ["db-listing-detail-v2"], // Bumped version to bust Next.js cache
  { revalidate: 1800, tags: ["listings"] },
);

async function getNearbyListings(
  key: string,
  latitude: number,
  longitude: number,
): Promise<DDFCard[]> {
  const rows = (await sql.query(
    `select card from listings
     where listing_key != $1
       and latitude is not null
       and longitude is not null
       and standard_status = 'Active'
       and (
         6371 * acos(
           cos(radians($2)) * cos(radians(latitude)) *
           cos(radians(longitude) - radians($3)) +
           sin(radians($2)) * sin(radians(latitude))
         )
       ) <= 15
     limit 3`,
    [key, latitude, longitude],
  )) as { card: DDFCard | string }[];

  return rows.map(({ card }) =>
    typeof card === "string" ? (JSON.parse(card) as DDFCard) : card,
  );
}

export const cachedNearbyListings = unstable_cache(
  getNearbyListings,
  ["db-nearby-listings-v1"],
  { revalidate: 1800, tags: ["listings"] },
);
