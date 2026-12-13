import { unstable_cache } from "next/cache";
import { getDDFProperties } from "@/lib/ddf";
import { NL_PROVINCE_FILTER, TYPE_FILTERS } from "@/lib/properties/query";
import { cachedListPage } from "@/lib/properties/db";
import { ddfCardToPropertyCard } from "@/components/frontend/ui/PropertyCard/DDFCardToPropertyCard";
import type { PropertyCardData } from "@/components/frontend/ui/PropertyCard/PropertyCard";
import type { DDFCard } from "@/lib/ddf";

type ListingTypeArg = "" | "for_sale" | "for_rent";

async function fetchLatestProperties(
  count: number,
  listingType: ListingTypeArg,
): Promise<PropertyCardData[]> {
  // ---------------------------------------------------------------- DB path
  if (process.env.LISTINGS_SOURCE === "db") {
    const { properties } = await cachedListPage(
      {
        q: "",
        city: "",
        area: "",
        listingType: listingType || "",
        openHouse: false,
        minPrice: null,
        maxPrice: null,
        beds: null,
        baths: null,
        type: "",
        sort: "newest",
        minSqft: null,
        maxSqft: null,
        waterfront: false,
        hasPool: false,
        hasFireplace: false,
        hasBasement: false,
      },
      1,
    );

    const filtered = properties.filter((c) => {
      const card = c as unknown as {
        propertyType?: string;
        price?: number | null;
        listingType?: string;
      };
      return (
        card.price !== null &&
        card.price !== undefined &&
        card.price > 0 &&
        card.listingType !== "" &&
        card.propertyType !== "Vacant Land" &&
        !card.propertyType?.includes("Commercial")
      );
    });

    return filtered
      .slice(0, count)
      .map((card) => ddfCardToPropertyCard(card as DDFCard));
  }

  // --------------------------------------------------------------- DDF path
  const filterClauses = [
    "InternetEntireListingDisplayYN eq true",
    NL_PROVINCE_FILTER,
    "(ListPrice gt 0 or LeaseAmount gt 0)",
    `not (${TYPE_FILTERS.Land})`,
    `not (${TYPE_FILTERS.Commercial})`,
  ];

  if (listingType === "for_rent") filterClauses.push("LeaseAmount gt 0");
  if (listingType === "for_sale") filterClauses.push("ListPrice gt 0");

  const query = new URLSearchParams({
    $top: String(count),
    $filter: filterClauses.join(" and "),
    $orderby: "OriginalEntryTimestamp desc",
  });

  const { properties } = await getDDFProperties(query);
  return properties.map((card) => ddfCardToPropertyCard(card));
}

const cachedFetchLatestProperties = unstable_cache(
  fetchLatestProperties,
  ["latest-properties-v2"],
  { revalidate: 900, tags: ["properties", "listings"] },
);

/**
 * Newest active NL listings. Returns [] if the DB is empty or DDF is down.
 * `listingType` narrows the fetch so rentals and sales each get their own
 * `count`-sized bucket instead of racing for a shared slot.
 */
export async function getLatestProperties(
  count = 12,
  listingType: ListingTypeArg = "",
): Promise<PropertyCardData[]> {
  try {
    return await cachedFetchLatestProperties(count, listingType);
  } catch (error) {
    console.error("getLatestProperties failed", error);
    return [];
  }
}
