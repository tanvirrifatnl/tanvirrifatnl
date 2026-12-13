import { afterEach, describe, expect, it, vi } from "vitest";

const { cachedListPage, dateKeyInTz, getDDFProperties } = vi.hoisted(() => ({
  cachedListPage: vi.fn(),
  dateKeyInTz: vi.fn(() => "2026-03-16"),
  getDDFProperties: vi.fn(),
}));

vi.mock("@/lib/properties/db", () => ({ cachedListPage }));
vi.mock("@/lib/ddf", () => ({ dateKeyInTz, getDDFProperties }));

import { fetchPropertyPage } from "./fetchPropertyPage";
import { DEFAULT_FILTERS, filtersFromRecord } from "./query";

const previousListingsSource = process.env.LISTINGS_SOURCE;

afterEach(() => {
  vi.clearAllMocks();
  if (previousListingsSource === undefined) {
    delete process.env.LISTINGS_SOURCE;
  } else {
    process.env.LISTINGS_SOURCE = previousListingsSource;
  }
});

describe("fetchPropertyPage", () => {
  it("serves city searches from the cached Newfoundland mirror in db mode", async () => {
    process.env.LISTINGS_SOURCE = "db";
    cachedListPage.mockResolvedValue({ properties: [], hasNextPage: false });

    const filters = filtersFromRecord({ city: "St. John's" });
    await fetchPropertyPage(filters, 1);

    expect(cachedListPage).toHaveBeenCalledWith(filters, 1);
    expect(getDDFProperties).not.toHaveBeenCalled();
  });

  it("uses the mirror for area and open-house filters in live-DDF mode", async () => {
    delete process.env.LISTINGS_SOURCE;
    cachedListPage.mockResolvedValue({ properties: [], hasNextPage: false });

    const areaFilters = filtersFromRecord({ area: "St. John's" });
    const openHouseFilters = filtersFromRecord({ openHouse: "true" });
    await fetchPropertyPage(areaFilters, 1);
    await fetchPropertyPage(openHouseFilters, 1);

    expect(cachedListPage).toHaveBeenNthCalledWith(1, areaFilters, 1);
    expect(cachedListPage).toHaveBeenNthCalledWith(
      2,
      openHouseFilters,
      1,
      "2026-03-16",
    );
    expect(getDDFProperties).not.toHaveBeenCalled();
  });

  it("uses the mirror for recommended ordering in live-DDF mode", async () => {
    delete process.env.LISTINGS_SOURCE;
    cachedListPage.mockResolvedValue({ properties: [], hasNextPage: false });

    await fetchPropertyPage(DEFAULT_FILTERS, 1);

    expect(cachedListPage).toHaveBeenCalledWith(DEFAULT_FILTERS, 1);
    expect(getDDFProperties).not.toHaveBeenCalled();
  });

  it("keeps explicit newest searches on live DDF in live-DDF mode", async () => {
    delete process.env.LISTINGS_SOURCE;
    getDDFProperties.mockResolvedValue({ properties: [] });

    await fetchPropertyPage(filtersFromRecord({ sort: "newest" }), 1);

    expect(getDDFProperties).toHaveBeenCalledOnce();
    expect(cachedListPage).not.toHaveBeenCalled();
  });
});
