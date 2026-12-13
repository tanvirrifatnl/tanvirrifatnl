import { toDDFCard } from "../ddf";

export type Raw = Record<string, unknown>;

/**
 * A listing is public only when it is active AND the entire listing may be
 * displayed on the internet. `StandardStatus` is not filterable on DDF, so this
 * is always applied locally.
 */
export function isVisible(raw: Raw): boolean {
  return (
    raw.StandardStatus === "Active" &&
    raw.InternetEntireListingDisplayYN === true
  );
}

const arr = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const str = (value: unknown): string => (typeof value === "string" ? value : "");
const num = (value: unknown): number | null =>
  typeof value === "number" ? value : Number(value) || null;

const hasCollectionValue = (value: unknown) => arr(value).length > 0;

/** Street-level fields that must never be stored when the address is hidden. */
const HIDDEN_ADDRESS_FIELDS = [
  "UnparsedAddress",
  "UnitNumber",
  "StreetNumber",
  "StreetName",
  "StreetSuffix",
  "StreetDirPrefix",
  "StreetDirSuffix",
  "Directions",
  "Latitude",
  "Longitude",
  "MapCoordinateVerifiedYN",
] as const;

/** Basement is a scalar string (or an empty collection in newer records). */
function basementValue(value: unknown): string {
  if (Array.isArray(value)) return value.filter((v) => typeof v === "string").join(",");
  return str(value);
}

export type ListingRow = {
  listing_key: string;
  city: string;
  city_lc: string;
  postal_code: string | null;
  search_text: string;
  list_price: number | null;
  lease_amount: number | null;
  listing_type: "for_sale" | "for_rent";
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  property_sub_type: string | null;
  common_interest: string | null;
  waterfront: boolean;
  has_pool: boolean;
  has_fireplace: boolean;
  has_basement: boolean;
  entry_ts: string | null;
  modified_ts: string;
  modified_raw: string;
  photos_change_ts: string | null;
  photos_change_raw: string | null;
  office_key: string | null;
  card: string;
  detail: string;
  // NEW FIELDS
  latitude: number | null;
  longitude: number | null;
  standard_status: string;
  full_record: string;
};

/**
 * Maps one DDF Property record to a `listings` row.
 */
export function toRow(raw: Raw): ListingRow {
  const card = toDDFCard(raw);
  const addressVisible = raw.InternetAddressDisplayYN !== false;
  const basement = basementValue(raw.Basement);

  // Keep the full raw record, minus hidden address fields
  const fullRecord = { ...raw };
  if (!addressVisible) {
    for (const field of HIDDEN_ADDRESS_FIELDS) {
      delete fullRecord[field];
    }
  }

  const media = arr(raw.Media).map((item) => {
    const source = item as Raw;
    return {
      MediaURL: source.MediaURL,
      Order: source.Order,
      PreferredPhotoYN: source.PreferredPhotoYN,
      MediaCategory: source.MediaCategory,
      LongDescription: source.LongDescription,
      ModificationTimestamp: source.ModificationTimestamp,
    };
  });

  const detail: Raw = { ...raw, Media: media };
  if (!addressVisible) {
    for (const field of HIDDEN_ADDRESS_FIELDS) delete detail[field];
  }

  const city = str(raw.City);
  const postal = str(raw.PostalCode);
  const searchParts = addressVisible
    ? [
        str(raw.UnparsedAddress),
        city,
        postal,
        str(raw.ListingKey),
        str(raw.ListingId),
      ]
    : [city, postal, str(raw.ListingKey), str(raw.ListingId)];

  const modifiedRaw = str(raw.ModificationTimestamp);
  const photosChangeRaw = str(raw.PhotosChangeTimestamp) || null;

  return {
    listing_key: str(raw.ListingKey),
    city,
    city_lc: city.toLowerCase(),
    postal_code: postal || null,
    search_text: searchParts.join(" ").toLowerCase(),
    list_price: num(raw.ListPrice),
    lease_amount: num(raw.LeaseAmount),
    listing_type: card.listingType,
    beds: card.bedrooms,
    baths: card.bathrooms,
    sqft: card.squareFeet,
    property_sub_type: str(raw.PropertySubType) || null,
    common_interest: str(raw.CommonInterest) || null,
    waterfront: arr(raw.WaterfrontFeatures).includes("Waterfront"),
    has_pool: hasCollectionValue(raw.PoolFeatures),
    has_fireplace: hasCollectionValue(raw.FireplaceFeatures),
    has_basement: basement !== "" && basement !== "None",
    entry_ts: str(raw.OriginalEntryTimestamp) || null,
    modified_ts: modifiedRaw,
    modified_raw: modifiedRaw,
    photos_change_ts: photosChangeRaw,
    photos_change_raw: photosChangeRaw,
    office_key: str(raw.ListOfficeKey) || null,
    card: JSON.stringify({
      ...card,
      listingOffice: null,
      openHouse: null,
      listingDate: null,
    }),
    detail: JSON.stringify(detail),
    // NEW FIELDS MAPPING
    latitude: addressVisible ? num(raw.Latitude) : null,
    longitude: addressVisible ? num(raw.Longitude) : null,
    standard_status: str(raw.StandardStatus),
    full_record: JSON.stringify(fullRecord),
  };
}
