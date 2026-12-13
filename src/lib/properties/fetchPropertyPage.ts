import { dateKeyInTz, getDDFProperties, type DDFCard } from "@/lib/ddf";
import { buildDDFQuery, type PropertyFilters } from "@/lib/properties/query";
import { cachedListPage } from "@/lib/properties/db";

export type PropertyPage = {
  properties: DDFCard[];
  hasNextPage: boolean;
};

const toPage = (page: {
  properties?: DDFCard[];
  nextLink?: string;
}): PropertyPage => ({
  properties: Array.isArray(page?.properties) ? page.properties : [],
  hasNextPage: Boolean(page?.nextLink),
});

export async function fetchPropertyPage(
  filters: PropertyFilters,
  page: number,
): Promise<PropertyPage> {
  if (
    process.env.LISTINGS_SOURCE === "db" ||
    filters.sort === "recommended" ||
    filters.area ||
    filters.openHouse
  ) {
    if (filters.openHouse) {
      return cachedListPage(filters, page, dateKeyInTz(new Date()));
    }
    return cachedListPage(filters, page);
  }
  if (filters.city) {
    // Exact city match is much cheaper on DDF than `contains`. The match mode
    // is decided from PAGE 1 (cached, so cheap) and then used for every page.
    // Deciding per page would make "Load more" return nothing for partial
    // city names, because exact matching finds nothing on page 2+.
    const exactFirst = await getDDFProperties(
      buildDDFQuery(filters, 1, { cityMode: "exact" }),
    );
    const exactHasRows =
      (Array.isArray(exactFirst?.properties) &&
        exactFirst.properties.length > 0) ||
      Boolean(exactFirst?.nextLink);

    if (exactHasRows) {
      if (page === 1) return toPage(exactFirst);
      return toPage(
        await getDDFProperties(
          buildDDFQuery(filters, page, { cityMode: "exact" }),
        ),
      );
    }
    // Exact found nothing: fall through to `contains` for every page.
  }

  return toPage(await getDDFProperties(buildDDFQuery(filters, page)));
}
