import type { Metadata } from "next";
import { after } from "next/server"; // Next 15.1+
import PropertiesExplorer from "@/components/frontend/section/DDF/PropertiesExplorer/PropertiesExplorer";
import { fetchPropertyPage } from "@/lib/properties/fetchPropertyPage";
import { getListingFacets } from "@/lib/properties/db";
import { filtersFromRecord, recordFromSearch } from "@/lib/properties/query";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Properties",
  description:
    "Browse REALTOR.ca homes and open houses across Newfoundland and Labrador.",
};

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = filtersFromRecord(recordFromSearch(await searchParams));
  const [first, facets] = await Promise.all([
    fetchPropertyPage(filters, 1),
    getListingFacets(),
  ]);

  // Warm page 2 in unstable_cache after the response is sent, so the first
  // "Load more" (or the client prefetch) is served from cache.
  if (first.hasNextPage) {
    after(() => fetchPropertyPage(filters, 2).catch(() => undefined));
  }

  return (
    <PropertiesExplorer
      initialFilters={filters}
      initialProperties={first.properties}
      initialHasNext={first.hasNextPage}
      facets={facets}
    />
  );
}
