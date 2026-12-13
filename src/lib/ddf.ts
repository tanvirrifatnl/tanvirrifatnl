import { unstable_cache } from "next/cache";

const TOKEN_URL = "https://identity.crea.ca/connect/token";
const API_URL = "https://ddfapi.realtor.ca/odata/v1";

/** Cards show a single hero photo, so only send one image per listing. */
const CARD_IMAGE_LIMIT = 1;

/** Seconds a DDF listings page stays cached. Well inside CREA's 24h freshness floor. */
const LISTINGS_REVALIDATE = 300;

/**
 * Starting batch size for `$filter` expressions. CREA's endpoint has
 * `MaxNodeCount = 100`; each `Key eq 'x'` or `Key in ('x','y',…)` item
 * costs AST nodes. We start here and recursively split on node-count 400s,
 * so it never breaks regardless of the server's actual ceiling.
 */
export const DDF_FILTER_CHUNK = 20;
const FILTER_CHUNK = DDF_FILTER_CHUNK;

/** How many office names to keep in-process before evicting the oldest. */
const OFFICE_CACHE_MAX = 2000;

/** Listings are Newfoundland-only, so "today" means today in St. John's. */
const LISTING_TZ = "America/St_Johns";

/** "YYYY-MM-DD" for the given instant in LISTING_TZ (en-CA formats as ISO). */
export function dateKeyInTz(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: LISTING_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Card fields only. Fetching whole Property records costs ~4 s / 386 KB per
 * page because of the full `Media` array; this trims it to ~2 s / 87 KB.
 * `BathroomsTotalDecimal` and `PropertyType` are not selectable on DDF.
 */
export const DDF_CARD_SELECT = [
  "ListingKey",
  "ListingId",
  "UnparsedAddress",
  "UnitNumber",
  "StreetNumber",
  "StreetName",
  "StreetSuffix",
  "City",
  "StateOrProvince",
  "PostalCode",
  "ListPrice",
  "LeaseAmount",
  "LeaseAmountFrequency",
  "BedroomsTotal",
  "BathroomsTotalInteger",
  "BuildingAreaTotal",
  "BuildingAreaUnits",
  "LivingArea",
  "LivingAreaUnits",
  "AboveGradeFinishedArea",
  "AboveGradeFinishedAreaUnits",
  "ParkingTotal",
  "PropertySubType",
  "CommonInterest",
  "StructureType",
  "YearBuilt",
  "LotSizeArea",
  "LotSizeUnits",
  "AssociationFee",
  "AssociationFeeFrequency",
  "TaxAnnualAmount",
  "OriginalEntryTimestamp",
  "ModificationTimestamp",
  "InternetEntireListingDisplayYN",
  "InternetAddressDisplayYN",
  "StandardStatus",
  "ListOfficeKey",
  "Media/MediaURL",
  "Media/Order",
  "Media/PreferredPhotoYN",
].join(",");


type Token = { access_token: string; expires_in: number };
type DDFResponse<T> = { value?: T[]; "@odata.nextLink"?: string };
type RawProperty = Record<string, unknown>;
type RawOffice = { OfficeKey?: unknown; OfficeName?: unknown };
type RawOpenHouse = {
  ListingKey?: unknown;
  OpenHouseDate?: unknown;
  OpenHouseStartTime?: unknown;
  OpenHouseEndTime?: unknown;
  OpenHouseStatus?: unknown;
};
type DDFErrorResponse = {
  error?: { details?: unknown; message?: unknown };
  error_description?: unknown;
  message?: unknown;
};

type TokenCache = { value: string; expiresAt: number };

let token: TokenCache | undefined;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function requiredEnv(name: "DDF_CLIENT_ID" | "DDF_CLIENT_SECRET") {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured.`);
  return value;
}

async function fetchAccessToken(): Promise<TokenCache> {
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: requiredEnv("DDF_CLIENT_ID"),
    client_secret: requiredEnv("DDF_CLIENT_SECRET"),
    scope: "DDFApi_Read",
  });
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  if (!response.ok)
    throw new Error(`DDF authentication failed (${response.status}).`);
  const data = (await response.json()) as Token;
  if (
    typeof data.access_token !== "string" ||
    typeof data.expires_in !== "number"
  ) {
    throw new Error("DDF authentication returned an invalid token response.");
  }
  return {
    value: data.access_token,
    expiresAt: Date.now() + Math.max(60, data.expires_in - 120) * 1000,
  };
}

/**
 * Shared across serverless instances via Next's data cache. The module-level
 * `token` still avoids a cache lookup on every request inside one instance.
 */
const cachedAccessToken = unstable_cache(fetchAccessToken, ["ddf-access-token"], {
  revalidate: 3300,
  tags: ["ddf-access-token"],
});

async function accessToken() {
  if (token && token.expiresAt > Date.now()) return token.value;

  try {
    const cached = await cachedAccessToken();
    if (cached.expiresAt > Date.now()) {
      token = cached;
      return cached.value;
    }
  } catch {
    // Outside the Next runtime (e.g. the backfill script) unstable_cache is
    // unavailable. Fall through to a direct token request.
  }

  token = await fetchAccessToken();
  return token.value;
}

export async function ddfFetch<T>(path: string): Promise<T> {
  const url = path.startsWith("http") ? path : `${API_URL}${path}`;
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let response: Response;
    try {
      response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${await accessToken()}`,
          Accept: "application/json",
        },
        cache: "no-store",
      });
    } catch (error) {
      if (attempt < maxAttempts) {
        await sleep(250 * 2 ** (attempt - 1));
        continue;
      }
      throw error;
    }

    if (response.ok) return response.json() as Promise<T>;

    // A cached token can be revoked before its TTL ends. Fetch a fresh token
    // directly (bypassing the shared cache, which may still serve the stale
    // one for the rest of this request) and retry once.
    if (response.status === 401 && attempt < maxAttempts) {
      token = await fetchAccessToken();
      continue;
    }

    const retryable = response.status === 429 || response.status >= 500;
    if (retryable && attempt < maxAttempts) {
      await sleep(250 * 2 ** (attempt - 1));
      continue;
    }

    const body = (await response
      .json()
      .catch(() => null)) as DDFErrorResponse | null;
    const detail =
      body?.error?.details ??
      body?.error?.message ??
      body?.error_description ??
      body?.message;
    const message =
      typeof detail === "string"
        ? `: ${detail.slice(0, 500).replace(/[.]+$/, "")}`
        : "";
    throw new Error(`DDF request failed (${response.status})${message}.`);
  }

  throw new Error("DDF request failed after retries.");
}

/**
 * True when the error is an OData 400 about node count. Used to decide
 * whether to split the batch and retry.
 */
function isNodeCountError(error: unknown): boolean {
  return error instanceof Error && error.message.includes("node count limit");
}

/**
 * Runs `task` on `items`, splitting in half and retrying recursively if the
 * server reports a node-count 400. If a single item still fails, it returns
 * `[]` for that slice with a warning — never throws. This is what guarantees
 * the listing page never dies on a DDF filter-size complaint.
 */
async function fetchInBatches<TItem, TResult>(
  items: TItem[],
  size: number,
  task: (batch: TItem[]) => Promise<TResult[]>,
): Promise<TResult[]> {
  const out: TResult[] = [];
  for (let i = 0; i < items.length; i += size) {
    const batch = items.slice(i, i + size);
    out.push(...(await runBatchWithSplit(batch, task)));
  }
  return out;
}

async function runBatchWithSplit<TItem, TResult>(
  batch: TItem[],
  task: (batch: TItem[]) => Promise<TResult[]>,
): Promise<TResult[]> {
  try {
    return await task(batch);
  } catch (error) {
    if (batch.length > 1 && isNodeCountError(error)) {
      const mid = Math.floor(batch.length / 2);
      const [a, b] = await Promise.all([
        runBatchWithSplit(batch.slice(0, mid), task),
        runBatchWithSplit(batch.slice(mid), task),
      ]);
      return [...a, ...b];
    }
    console.warn(
      `[ddf] batch of ${batch.length} failed${isNodeCountError(error) ? " (node count, no further split possible)" : ""}:`,
      error instanceof Error ? error.message : error,
    );
    return [];
  }
}

const text = (value: unknown) => (typeof value === "string" ? value : "");
const number = (value: unknown) =>
  typeof value === "number" ? value : Number(value) || null;

/** Money-like values can arrive as "1692" or "1,692"; 0 means "not provided". */
const money = (value: unknown) => {
  if (typeof value === "number") return value > 0 ? value : null;
  if (typeof value === "string") {
    const n = Number(value.replace(/[^0-9.]/g, ""));
    return n > 0 ? n : null;
  }
  return null;
};

const PROVINCES: Record<string, string> = {
  alberta: "AB",
  "british columbia": "BC",
  manitoba: "MB",
  "new brunswick": "NB",
  "newfoundland and labrador": "NL",
  "nova scotia": "NS",
  "northwest territories": "NT",
  nunavut: "NU",
  ontario: "ON",
  "prince edward island": "PE",
  quebec: "QC",
  québec: "QC",
  saskatchewan: "SK",
  yukon: "YT",
};

const provinceCode = (value: string) => PROVINCES[value.toLowerCase()] ?? value;

/** Converts an area to square feet, honouring the *Units field (m² vs ft²). */
function areaToSqft(value: unknown, units: unknown) {
  const area = number(value);
  if (!area) return null;
  const u = text(units).toLowerCase();
  const isMetric = u.includes("meter") || u.includes("metre") || u === "m2";
  return Math.round(isMetric ? area * 10.7639 : area);
}

function formatLotSize(value: unknown, units: unknown) {
  const area = number(value);
  if (!area) return null;
  const u = text(units).toLowerCase();
  const formatted = new Intl.NumberFormat("en-CA", {
    maximumFractionDigits: 2,
  }).format(area);
  if (u.includes("acre")) return `${formatted} ac`;
  if (u.includes("hectare")) return `${formatted} ha`;
  if (u.includes("meter") || u.includes("metre")) return `${formatted} m²`;
  return `${formatted} sq ft`;
}

export type DDFCard = {
  listingKey: string;
  title: string;
  /** Full line: street, city, province (street omitted when the address is hidden). */
  address: string;
  city: string;
  /** Street line only. Empty when the listing hides its address. */
  street: string;
  /** "Toronto, ON" */
  locality: string;
  price: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  squareFeet: number | null;
  parkingSpaces: number | null;
  imageUrl: string | null;
  images: { url: string; alt: string }[];
  propertyType: string;
  /** First StructureType value, e.g. "House", "Apartment". */
  structureType: string | null;
  yearBuilt: number | null;
  /** Pre-formatted, e.g. "0.25 ac". */
  lotSize: string | null;
  associationFee: number | null;
  associationFeeFrequency: string | null;
  annualTax: number | null;
  /** Next open house, pre-formatted, e.g. "Sat 2–4 PM". Filled by the getters. */
  openHouse: string | null;
  listingType: "for_sale" | "for_rent";
  priceSuffix: string | null;
  listingOffice: string | null;
  listingDate: string | null;
  latitude: number | null;
  longitude: number | null;
};

export type DDFOpenHouse = {
  date: string | null;
  start: string | null;
  end: string | null;
  status: string | null;
};

export type DDFDetailSection = {
  title: string;
  details: { label: string; value: string }[];
};

export function toDDFCard(property: RawProperty): DDFCard {
  const images = ddfMedia(property)
    .slice(0, CARD_IMAGE_LIMIT)
    .map((item) => ({ url: item.url as string, alt: item.alt }));
  const address = [
    property.UnitNumber,
    property.StreetNumber,
    property.StreetName,
    property.StreetSuffix,
  ]
    .map(text)
    .filter(Boolean)
    .join(" ");
  const city = text(property.City);
  const province = provinceCode(text(property.StateOrProvince));
  const leaseAmount = number(property.LeaseAmount);
  const leaseFrequency = text(property.LeaseAmountFrequency);
  // Original entry date is closer to "listed on" than the last-modified date.
  const entryDate = text(
    property.OriginalEntryTimestamp ?? property.ModificationTimestamp,
  );
  const addressVisible = property.InternetAddressDisplayYN !== false;
  const propertyType =
    text(property.PropertySubType ?? property.PropertyType) || "Property";
  const displayAddress = addressVisible
    ? [address, city, text(property.StateOrProvince)]
    : [city, text(property.StateOrProvince)];
  const structure = Array.isArray(property.StructureType)
    ? text(property.StructureType[0])
    : text(property.StructureType);
  return {
    listingKey: text(property.ListingKey),
    title: addressVisible
      ? text(property.UnparsedAddress) ||
        [address, city].filter(Boolean).join(", ") ||
        "Property listing"
      : [propertyType, city ? `in ${city}` : ""].filter(Boolean).join(" "),
    address: displayAddress.filter(Boolean).join(", "),
    city,
    street: addressVisible ? address : "",
    locality: [city, province].filter(Boolean).join(", "),
    price: number(property.ListPrice ?? property.LeaseAmount),
    bedrooms: number(property.BedroomsTotal),
    bathrooms: number(
      property.BathroomsTotalInteger ?? property.BathroomsTotalDecimal,
    ),
    squareFeet:
      areaToSqft(property.BuildingAreaTotal, property.BuildingAreaUnits) ??
      areaToSqft(property.LivingArea, property.LivingAreaUnits) ??
      areaToSqft(
        property.AboveGradeFinishedArea,
        property.AboveGradeFinishedAreaUnits,
      ),
    parkingSpaces: number(property.ParkingTotal),
    imageUrl: images[0]?.url ?? null,
    images,
    propertyType,
    structureType: structure || null,
    yearBuilt: number(property.YearBuilt),
    lotSize: formatLotSize(property.LotSizeArea, property.LotSizeUnits),
    associationFee: money(property.AssociationFee),
    associationFeeFrequency: text(property.AssociationFeeFrequency) || null,
    annualTax: money(property.TaxAnnualAmount),
    openHouse: null,
    listingType:
      leaseAmount !== null && leaseAmount > 0 ? "for_rent" : "for_sale",
    priceSuffix:
      {
        "Bi-monthly": "per two months",
        "Bi-weekly": "every two weeks",
        Daily: "per day",
        Monthly: "per month",
        Quarterly: "per quarter",
        Weekly: "per week",
        Yearly: "per year",
      }[leaseFrequency] ?? null,
    listingOffice: null,
    listingDate: formatListingDate(entryDate),
    latitude: addressVisible ? number(property.Latitude) : null,
    longitude: addressVisible ? number(property.Longitude) : null,
  };
}

function displayDDFValue(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "number")
    return new Intl.NumberFormat("en-CA").format(value);
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    const values = value
      .map((item) => (typeof item === "string" ? item.trim() : ""))
      .filter(Boolean);
    return values.length ? values.join(", ") : null;
  }
  return null;
}

function appendDDFDetail(
  details: { label: string; value: string }[],
  property: RawProperty,
  label: string,
  key: string,
  unitsKey?: string,
) {
  const value = displayDDFValue(property[key]);
  if (!value) return;
  const units = unitsKey ? displayDDFValue(property[unitsKey]) : null;
  const rawValue = property[key];
  const formattedValue =
    (key === "TaxAnnualAmount" || key === "AssociationFee") &&
    typeof rawValue === "number"
      ? new Intl.NumberFormat("en-CA", {
          style: "currency",
          currency: "CAD",
          maximumFractionDigits: 0,
        }).format(rawValue)
      : value;
  details.push({
    label,
    value: units ? `${formattedValue} ${units}` : formattedValue,
  });
}

export function ddfDetailSections(property: RawProperty): DDFDetailSection[] {
  const sections: DDFDetailSection[] = [];
  const groups = [
    {
      title: "Interior & layout",
      fields: [
        ["Bedrooms", "BedroomsTotal"],
        ["Bedrooms above grade", "BedroomsAboveGrade"],
        ["Bedrooms below grade", "BedroomsBelowGrade"],
        ["Bathrooms", "BathroomsTotalInteger"],
        ["Partial bathrooms", "BathroomsPartial"],
        ["Living area", "LivingArea", "LivingAreaUnits"],
        [
          "Finished area above grade",
          "AboveGradeFinishedArea",
          "AboveGradeFinishedAreaUnits",
        ],
        ["Building area", "BuildingAreaTotal", "BuildingAreaUnits"],
        ["Stories", "Stories"],
        ["Fireplaces", "FireplacesTotal"],
        ["Fireplace", "FireplaceYN"],
        ["Basement", "Basement"],
        ["Appliances", "Appliances"],
        ["Interior features", "BuildingFeatures"],
        ["Flooring", "Flooring"],
      ],
    },
    {
      title: "Property & lot",
      fields: [
        ["Property type", "PropertySubType"],
        ["Ownership", "CommonInterest"],
        ["Structure", "StructureType"],
        ["Year built", "YearBuilt"],
        ["Lot size", "LotSizeArea", "LotSizeUnits"],
        ["Lot dimensions", "LotSizeDimensions"],
        ["Lot features", "LotFeatures"],
        ["Exterior features", "ExteriorFeatures"],
        ["View", "View"],
        ["Waterfront", "WaterfrontFeatures"],
        ["Zoning", "Zoning"],
        ["Zoning description", "ZoningDescription"],
      ],
    },
    {
      title: "Systems & utilities",
      fields: [
        ["Heating", "Heating"],
        ["Cooling", "Cooling"],
        ["Utilities", "Utilities"],
        ["Water source", "WaterSource"],
        ["Sewer", "Sewer"],
        ["Roof", "Roof"],
        ["Construction", "ConstructionMaterials"],
        ["Foundation", "FoundationDetails"],
        ["Parking spaces", "ParkingTotal"],
        ["Parking features", "ParkingFeatures"],
        ["Accessibility", "AccessibilityFeatures"],
      ],
    },
    {
      title: "Taxes & fees",
      fields: [
        ["Annual property tax", "TaxAnnualAmount"],
        ["Tax year", "TaxYear"],
        ["Association fee", "AssociationFee"],
        ["Association fee frequency", "AssociationFeeFrequency"],
        ["Fee includes", "AssociationFeeIncludes"],
        ["Association", "AssociationName"],
      ],
    },
  ];

  for (const group of groups) {
    const details: { label: string; value: string }[] = [];
    for (const [label, key, unitsKey] of group.fields) {
      appendDDFDetail(details, property, label, key, unitsKey);
    }
    if (details.length) sections.push({ title: group.title, details });
  }

  return sections;
}

export function formatListingDate(value: string) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const dateKey = dateKeyInTz(date);
  const today = dateKeyInTz(new Date());
  const yesterday = dateKeyInTz(new Date(Date.now() - 24 * 60 * 60 * 1000));

  if (dateKey === today) return "Today";
  if (dateKey === yesterday) return "Yesterday";
  return date.toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: LISTING_TZ,
  });
}

/**
 * In-process cache of OfficeKey → OfficeName. Offices are stable and there
 * are only a few thousand of them; once seen, we never fetch them again.
 */
const officeNameCache = new Map<string, string>();

/**
 * Resolve office names for the given keys. Uses `in (...)` (fewer AST nodes
 * than `eq … or eq …`), chunks to `FILTER_CHUNK`, and recursively splits any
 * batch that trips the server's node-count limit. Never throws: if names
 * can't be resolved, cards render without an office label.
 */
/** Resolve office names for the given keys. */
async function resolveOfficeNames(
  officeKeys: string[],
): Promise<Map<string, string>> {
  const uniqueKeys = [...new Set(officeKeys.filter(Boolean))];
  if (uniqueKeys.length === 0) return new Map<string, string>();

  const result = new Map<string, string>();
  const missing: string[] = [];
  for (const key of uniqueKeys) {
    const cached = officeNameCache.get(key);
    if (cached) result.set(key, cached);
    else missing.push(key);
  }
  if (missing.length === 0) return result;

  const offices = await fetchInBatches(
    missing,
    FILTER_CHUNK,
    async (batch): Promise<RawOffice[]> => {
      const filter = `OfficeKey in (${batch
        .map((key) => `'${key.replace(/'/g, "''")}'`)
        .join(",")})`;
      const query = new URLSearchParams({
        $select: "OfficeKey,OfficeName",
        $filter: filter,
        $top: String(Math.max(batch.length, 20)),
      });
      const data = await ddfFetch<DDFResponse<RawOffice>>(
        `/Office?${query.toString()}`,
      );
      return data.value ?? [];
    },
  );

  for (const office of offices) {
    const key = text(office.OfficeKey);
    const name = text(office.OfficeName);
    if (!key || !name) continue;
    result.set(key, name);
    officeNameCache.set(key, name);
    if (officeNameCache.size > OFFICE_CACHE_MAX) {
      const oldest = officeNameCache.keys().next().value;
      if (oldest) officeNameCache.delete(oldest);
    }
  }
  return result;
}

/**
 * Office names are stable, so cache the whole batch for an hour. Returns an
 * entries array (not a Map) because cache values must be serialisable.
 */
const cachedOfficeNames = unstable_cache(
  async (keys: string[]) => [...(await resolveOfficeNames(keys)).entries()],
  ["ddf-office-names"],
  { revalidate: 3600, tags: ["ddf-offices"] },
);

export async function fetchOfficeNames(
  officeKeys: string[],
): Promise<Map<string, string>> {
  const keys = [...new Set(officeKeys.filter(Boolean))].sort();
  if (keys.length === 0) return new Map();

  try {
    return new Map(await cachedOfficeNames(keys));
  } catch {
    // Outside the Next runtime the data cache is unavailable.
    return resolveOfficeNames(keys);
  }
}

function formatClock(value: string) {
  const [h, m] = value.split(":").map(Number);
  if (!Number.isFinite(h)) return null;
  const minutes = m ? `:${String(m).padStart(2, "0")}` : "";
  return { text: `${h % 12 || 12}${minutes}`, meridiem: h >= 12 ? "PM" : "AM" };
}

/** "today 2–4 PM", "tomorrow 11 AM–1 PM", "Sat 2–4 PM", "Nov 15, 2–4 PM". */
export function formatOpenHouse(date: string, start: string, end: string) {
  const day = date.slice(0, 10);
  const when = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(when.getTime())) return null;
  // The open-house date is a calendar date with no timezone, so parsing it as
  // UTC midnight is fine. Only "today" needs the local zone.
  const today = Date.parse(`${dateKeyInTz(new Date())}T00:00:00Z`);
  const diff = Math.round((when.getTime() - today) / 86_400_000);

  const label =
    diff === 0
      ? "today"
      : diff === 1
        ? "tomorrow"
        : diff < 7
          ? when.toLocaleDateString("en-CA", {
              weekday: "short",
              timeZone: "UTC",
            })
          : when.toLocaleDateString("en-CA", {
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            });

  const s = formatClock(start);
  const e = formatClock(end);
  const time =
    s && e
      ? s.meridiem === e.meridiem
        ? `${s.text}–${e.text} ${e.meridiem}`
        : `${s.text} ${s.meridiem}–${e.text} ${e.meridiem}`
      : s
        ? `${s.text} ${s.meridiem}`
        : "";
  return time ? `${label}${diff >= 7 ? "," : ""} ${time}` : label;
}

/**
 * Next upcoming open house record per listing, with raw date/time fields.
 * Same batching + recursive-split strategy as `fetchOfficeNames`, and never
 * throws — a failure just hides the chip.
 */
async function resolveOpenHouseRecords(
  listingKeys: string[],
): Promise<Map<string, DDFOpenHouse>> {
  const result = new Map<string, DDFOpenHouse>();
  const keys = [...new Set(listingKeys.filter(Boolean))];
  if (keys.length === 0) return result;

  const today = dateKeyInTz(new Date());

  const all = await fetchInBatches(
    keys,
    FILTER_CHUNK,
    async (batch): Promise<RawOpenHouse[]> => {
      const query = new URLSearchParams({
        $select:
          "ListingKey,OpenHouseDate,OpenHouseStartTime,OpenHouseEndTime,OpenHouseStatus",
        $filter: `ListingKey in (${batch
          .map((key) => `'${key.replace(/'/g, "''")}'`)
          .join(",")})`,
        $top: "100",
      });
      const data = await ddfFetch<DDFResponse<RawOpenHouse>>(
        `/OpenHouse?${query.toString()}`,
      );
      return data.value ?? [];
    },
  );

  const upcoming = all
    .map((house) => ({
      key: text(house.ListingKey),
      date: text(house.OpenHouseDate).slice(0, 10),
      start: text(house.OpenHouseStartTime),
      end: text(house.OpenHouseEndTime),
      status: text(house.OpenHouseStatus).toLowerCase(),
    }))
    .filter(
      (house) =>
        house.key &&
        house.date >= today &&
        house.status !== "cancelled" &&
        house.status !== "ended",
    )
    .sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));

  for (const house of upcoming) {
    if (result.has(house.key)) continue;
    result.set(house.key, {
      date: house.date || null,
      start: house.start || null,
      end: house.end || null,
      status: house.status || null,
    });
  }
  return result;
}

/** Open-house chips change slowly, so a five-minute cache is plenty. */
const cachedOpenHouseRecords = unstable_cache(
  async (keys: string[]) => [...(await resolveOpenHouseRecords(keys)).entries()],
  ["ddf-open-houses"],
  { revalidate: 300, tags: ["ddf-open-houses"] },
);

export async function fetchOpenHouseRecords(
  listingKeys: string[],
): Promise<Map<string, DDFOpenHouse>> {
  const keys = [...new Set(listingKeys.filter(Boolean))].sort();
  if (keys.length === 0) return new Map();

  try {
    return new Map(await cachedOpenHouseRecords(keys));
  } catch {
    // Outside the Next runtime the data cache is unavailable.
    return resolveOpenHouseRecords(keys);
  }
}

/** Formatted open-house label per listing, for cards rendered from live DDF. */
async function getOpenHouses(listingKeys: string[]) {
  const result = new Map<string, string>();
  const records = await fetchOpenHouseRecords(listingKeys);
  for (const [key, house] of records) {
    if (!house.date) continue;
    const label = formatOpenHouse(
      house.date,
      house.start ?? "",
      house.end ?? "",
    );
    if (label) result.set(key, label);
  }
  return result;
}

export type DDFPage = { properties: DDFCard[]; nextLink?: string };

/**
 * Internal implementation. Takes the query as a pre-serialised string so
 * `unstable_cache` can hash it correctly — a raw `URLSearchParams` would
 * stringify to `{}` and every page would share one cache entry.
 */
async function fetchDDFProperties(queryString: string): Promise<DDFPage> {
  const query = new URLSearchParams(queryString);
  // Callers that need extra fields can pass their own $select; pages only
  // render card fields, so default to the small projection.
  if (!query.has("$select")) query.set("$select", DDF_CARD_SELECT);
  const data = await ddfFetch<DDFResponse<RawProperty>>(
    `/Property?${query.toString()}`,
  );
  // DDF marks StandardStatus non-filterable, so enforce the active-only rule locally.
  const activeProperties = (data.value ?? []).filter(
    (property) => property.StandardStatus === "Active",
  );
  const cards = activeProperties.map(toDDFCard);
  const [officeNames, openHouses] = await Promise.all([
    fetchOfficeNames(
      activeProperties.map((property) => text(property.ListOfficeKey)),
    ),
    getOpenHouses(cards.map((card) => card.listingKey)),
  ]);

  return {
    properties: cards.map((card, index) => ({
      ...card,
      listingOffice:
        officeNames.get(text(activeProperties[index].ListOfficeKey)) ?? null,
      openHouse: openHouses.get(card.listingKey) ?? null,
    })),
    nextLink: data["@odata.nextLink"],
  };
}

const getDDFPropertiesCached = unstable_cache(
  fetchDDFProperties,
  ["ddf-properties"],
  { revalidate: LISTINGS_REVALIDATE, tags: ["ddf-properties"] },
);

/**
 * Cached public entry point. Accepts `URLSearchParams` so existing callers
 * (`fetchPropertyPage`, `getLatestProperties`, …) compile unchanged.
 */
export function getDDFProperties(query: URLSearchParams): Promise<DDFPage> {
  return getDDFPropertiesCached(query.toString());
}

export async function getDDFProperty(listingKey: string) {
  // ListingKey is an opaque DDF key; encode it before constructing the OData key segment.
  const property = await ddfFetch<RawProperty>(
    `/Property('${encodeURIComponent(listingKey).replace(/'/g, "''")}')`,
  );
  if (
    property.StandardStatus !== "Active" ||
    property.InternetEntireListingDisplayYN !== true
  ) {
    throw new Error("DDF listing is not available for public display.");
  }
  const card = toDDFCard(property);
  const [officeNames, openHouses] = await Promise.all([
    fetchOfficeNames([text(property.ListOfficeKey)]),
    getOpenHouses([card.listingKey]),
  ]);
  card.listingOffice = officeNames.get(text(property.ListOfficeKey)) ?? null;
  card.openHouse = openHouses.get(card.listingKey) ?? null;
  return { raw: property, card };
}

const DOCUMENT_URL = /\.(pdf|docx?|xlsx?|pptx?)(\?|#|$)/i;

/** Photos only: Media also carries floor plans, documents, videos and tours. */
function isPhoto(item: Record<string, unknown>) {
  const url = text(item.MediaURL ?? item.Uri ?? item.URL);
  if (!url) return false;
  const category = text(item.MediaCategory);
  return category ? /photo|image/i.test(category) : !DOCUMENT_URL.test(url);
}

export function ddfMedia(property: RawProperty) {
  const media = Array.isArray(property.Media)
    ? (property.Media as Record<string, unknown>[])
    : [];
  const withUrl = media.filter((item) =>
    text(item.MediaURL ?? item.Uri ?? item.URL),
  );
  const photos = withUrl.filter(isPhoto);
  // If categories are unexpected, fall back to anything that is not a document.
  const usable = photos.length
    ? photos
    : withUrl.filter(
        (item) =>
          !DOCUMENT_URL.test(text(item.MediaURL ?? item.Uri ?? item.URL)),
      );
  return usable
    .sort((a, b) => {
      const preferred =
        Number(b.PreferredPhotoYN === true) -
        Number(a.PreferredPhotoYN === true);
      return preferred || (number(a.Order) ?? 0) - (number(b.Order) ?? 0);
    })
    .map((item, index) => ({
      id: index,
      url: text(item.MediaURL ?? item.Uri ?? item.URL) || null,
      alt:
        text(item.ShortDescription ?? item.LongDescription) || "Property image",
    }))
    .filter((item) => item.url);
}
