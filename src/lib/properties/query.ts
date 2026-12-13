export const PAGE_SIZE = 24;

export type ListingType = "" | "for_sale" | "for_rent";
export type PropertyKind = "" | "Residential" | "Condo" | "Commercial" | "Land";
export type SortKey =
  | "recommended"
  | "newest"
  | "price_asc"
  | "price_desc";

export type PropertyFilters = {
  q: string;
  city: string;
  area: string;
  listingType: ListingType;
  openHouse: boolean;
  minPrice: number | null;
  maxPrice: number | null;
  beds: number | null;
  baths: number | null;
  type: PropertyKind;
  sort: SortKey;
  minSqft: number | null;
  maxSqft: number | null;
  waterfront: boolean;
  hasBasement: boolean;
  hasPool: boolean;
  hasFireplace: boolean;
};

export const DEFAULT_FILTERS: PropertyFilters = {
  q: "",
  city: "",
  area: "",
  listingType: "",
  openHouse: false,
  minPrice: null,
  maxPrice: null,
  beds: null,
  baths: null,
  type: "",
  sort: "recommended",
  minSqft: null,
  maxSqft: null,
  waterfront: false,
  hasBasement: false,
  hasPool: false,
  hasFireplace: false,
};

const LISTING_TYPES = ["", "for_sale", "for_rent"] as const;
const KINDS = ["", "Residential", "Condo", "Commercial", "Land"] as const;
const SORTS = ["recommended", "newest", "price_asc", "price_desc"] as const;

const toNumber = (value?: string) =>
  value && /^\d+(\.\d+)?$/.test(value) ? Number(value) : null;

const pick = <T extends string>(
  value: string | undefined,
  allowed: readonly T[],
  fallback: T,
): T => allowed.find((item) => item === value) ?? fallback;

export function filtersFromRecord(
  record: Record<string, string | undefined>,
): PropertyFilters {
  return {
    q: (record.q ?? "").trim().slice(0, 100),
    city: (record.city ?? "").trim().slice(0, 100),
    area: (record.area ?? "").trim().slice(0, 100),
    listingType: pick(record.listingType, LISTING_TYPES, ""),
    openHouse: record.openHouse === "true",
    minPrice: toNumber(record.minPrice),
    maxPrice: toNumber(record.maxPrice),
    beds: toNumber(record.beds),
    baths: toNumber(record.baths),
    type: pick(record.type, KINDS, ""),
    sort: pick(record.sort, SORTS, "recommended"),
    minSqft: toNumber(record.minSqft),
    maxSqft: toNumber(record.maxSqft),
    waterfront: record.waterfront === "true",
    hasBasement: record.hasBasement === "true",
    hasPool: record.hasPool === "true",
    hasFireplace: record.hasFireplace === "true",
  };
}

export function recordFromSearch(
  search: Record<string, string | string[] | undefined>,
): Record<string, string | undefined> {
  return Object.fromEntries(
    Object.entries(search).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
}

export function filtersToSearchParams(filters: PropertyFilters) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.city) params.set("city", filters.city);
  if (filters.area) params.set("area", filters.area);
  if (filters.listingType) params.set("listingType", filters.listingType);
  if (filters.openHouse) params.set("openHouse", "true");
  if (filters.minPrice !== null) params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== null) params.set("maxPrice", String(filters.maxPrice));
  if (filters.beds !== null) params.set("beds", String(filters.beds));
  if (filters.baths !== null) params.set("baths", String(filters.baths));
  if (filters.type) params.set("type", filters.type);
  if (filters.sort !== "recommended") params.set("sort", filters.sort);

  if (filters.minSqft !== null) params.set("minSqft", String(filters.minSqft));
  if (filters.maxSqft !== null) params.set("maxSqft", String(filters.maxSqft));
  if (filters.waterfront) params.set("waterfront", "true");
  if (filters.hasBasement) params.set("hasBasement", "true");
  if (filters.hasPool) params.set("hasPool", "true");
  if (filters.hasFireplace) params.set("hasFireplace", "true");

  return params;
}

export function activeFilterCount(filters: PropertyFilters) {
  return [
    filters.q,
    filters.city,
    filters.area,
    filters.listingType,
    filters.openHouse || null,
    filters.minPrice,
    filters.maxPrice,
    filters.beds,
    filters.baths,
    filters.type,
    filters.minSqft,
    filters.maxSqft,
    filters.waterfront || null,
    filters.hasBasement || null,
    filters.hasPool || null,
    filters.hasFireplace || null,
  ].filter((value) => value !== "" && value !== null).length;
}

export const TYPE_FILTERS: Record<Exclude<PropertyKind, "">, string> = {
  Residential:
    "PropertySubType eq 'Single Family' or PropertySubType eq 'Multi-family'",
  Condo: "CommonInterest eq 'Condo/Strata'",
  Commercial:
    "PropertySubType eq 'Office' or PropertySubType eq 'Retail' or PropertySubType eq 'Business' or PropertySubType eq 'Industrial' or PropertySubType eq 'Parking' or PropertySubType eq 'Institutional - Special Purpose' or PropertySubType eq 'Hospitality'",
  Land: "PropertySubType eq 'Vacant Land'",
};

export const NL_PROVINCE = "Newfoundland & Labrador";
export const NL_PROVINCE_FILTER = `StateOrProvince eq '${NL_PROVINCE}'`;

export type PropertyFacets = {
  total: number;
  forSale: number;
  forRent: number;
  house: number;
  condo: number;
  commercial: number;
  land: number;
  openHouses: number;
  areas: { name: string; count: number }[];
};

export type CityMatchMode = "exact" | "contains";

export function buildDDFQuery(
  filters: PropertyFilters,
  page: number,
  options: { cityMode?: CityMatchMode } = {},
) {
  const safePage = Math.max(1, Math.min(1000, page));
  const clauses = ["InternetEntireListingDisplayYN eq true", NL_PROVINCE_FILTER];

  if (filters.q) {
    const q = filters.q.replace(/'/g, "''");
    clauses.push(
      `(contains(UnparsedAddress,'${q}') or contains(City,'${q}') or contains(PostalCode,'${q}') or contains(ListingKey,'${q}'))`,
    );
  }

  if (filters.city) {
    const city = filters.city.replace(/'/g, "''");
    clauses.push(
      options.cityMode === "exact"
        ? `City eq '${city}'`
        : `(contains(City,'${city}') or contains(PostalCode,'${city}'))`,
    );
  }

  if (filters.area) {
    const area = filters.area.replace(/'/g, "''");
    clauses.push(`City eq '${area}'`);
  }

  if (filters.listingType === "for_rent") clauses.push("LeaseAmount gt 0");
  if (filters.listingType === "for_sale") clauses.push("ListPrice gt 0");

  const priceFields =
    filters.listingType === "for_rent"
      ? ["LeaseAmount"]
      : filters.listingType === "for_sale"
        ? ["ListPrice"]
        : ["ListPrice", "LeaseAmount"];

  const min = filters.minPrice;
  const max = filters.maxPrice;
  if (min !== null) {
    clauses.push(`(${priceFields.map((f) => `${f} ge ${min}`).join(" or ")})`);
  }
  if (max !== null) {
    clauses.push(`(${priceFields.map((f) => `${f} le ${max}`).join(" or ")})`);
  }

  if (filters.beds !== null) clauses.push(`BedroomsTotal ge ${filters.beds}`);
  if (filters.baths !== null) clauses.push(`BathroomsTotalInteger ge ${filters.baths}`);
  if (filters.type) clauses.push(`(${TYPE_FILTERS[filters.type]})`);

  // --- EXTENDED FILTERS: RESO OData v4 collection syntax ---
  if (filters.minSqft !== null) clauses.push(`LivingArea ge ${filters.minSqft}`);
  if (filters.maxSqft !== null) clauses.push(`LivingArea le ${filters.maxSqft}`);

  // Waterfront: RESO enum collection. The fully-qualified enum namespace
  // form (org.reso.metadata.enums.WaterfrontFeatures'Waterfront') is
  // rejected by CREA DDF with a 400; use a lambda predicate instead.
  if (filters.waterfront) {
    clauses.push("WaterfrontFeatures/any(w: w eq 'Waterfront')");
  }

  // Pool / Fireplace are RESO collections — any() = "not empty".
  if (filters.hasPool) {
    clauses.push("PoolFeatures/any()");
  }

  if (filters.hasFireplace) {
    clauses.push("FireplaceFeatures/any()");
  }

  // Basement is a scalar string in RESO, not a collection. any() would 400.
  if (filters.hasBasement) {
    clauses.push("Basement ne null and Basement ne 'None'");
  }

  const primaryPrice =
    filters.listingType === "for_rent" ? "LeaseAmount" : "ListPrice";
  const orderby = {
    recommended: "OriginalEntryTimestamp desc,ListingKey asc",
    newest: "OriginalEntryTimestamp desc,ListingKey asc",
    price_asc: `${primaryPrice} asc,ListingKey asc`,
    price_desc: `${primaryPrice} desc,ListingKey asc`,
  }[filters.sort];

  return new URLSearchParams({
    $top: String(PAGE_SIZE),
    $skip: String((safePage - 1) * PAGE_SIZE),
    $filter: clauses.join(" and "),
    $orderby: orderby,
  });
}
