import { describe, expect, it, vi } from "vitest";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  unstable_cache: (fn: (...args: never[]) => unknown) => fn,
}));
vi.mock("../db", () => ({ sql: { query } }));
vi.mock("../ddf", () => ({
  dateKeyInTz: () => "2026-03-16",
  formatListingDate: vi.fn(),
  formatOpenHouse: vi.fn(),
}));

import { buildListingSql, getListingFacets } from "./db";
import { DEFAULT_FILTERS } from "./query";

describe("buildListingSql", () => {
  it("ranks St. John's, two-apartment, and single-family listings by default", () => {
    const { text } = buildListingSql(DEFAULT_FILTERS, 1, false);
    const cityPriority = text.indexOf("regexp_replace");
    const apartmentPriority = text.indexOf("'multifamily'");
    const singleFamilyPriority = text.indexOf("= 'single family'");
    const newestTieBreak = text.indexOf("l.entry_ts desc nulls last");

    expect(cityPriority).toBeGreaterThan(-1);
    expect(apartmentPriority).toBeGreaterThan(cityPriority);
    expect(singleFamilyPriority).toBeGreaterThan(apartmentPriority);
    expect(newestTieBreak).toBeGreaterThan(singleFamilyPriority);
  });

  it("filters by exact area and upcoming open-house date", () => {
    const { text, params } = buildListingSql(
      {
        ...DEFAULT_FILTERS,
        area: "St. John's",
        openHouse: true,
      },
      1,
      false,
      "2026-03-16",
    );

    expect(text).toContain(") in ($1, $2)");
    expect(text).toContain(
      "(nullif(l.next_open_house::text, '')::jsonb)->>'date' >= $3",
    );
    expect(params).toEqual(["stjohns", "saintjohns", "2026-03-16"]);
  });

  it("matches CBS listings whether DDF calls the city CBS or Conception Bay South", () => {
    const { text, params } = buildListingSql(
      { ...DEFAULT_FILTERS, area: "CBS" },
      1,
      false,
    );

    expect(text).toContain(") in ($1, $2)");
    expect(params).toEqual(["cbs", "conceptionbaysouth"]);
  });

  it("supports feature columns stored as either booleans or text", () => {
    const { text } = buildListingSql(
      {
        ...DEFAULT_FILTERS,
        waterfront: true,
        hasPool: true,
        hasFireplace: true,
        hasBasement: true,
      },
      1,
      false,
    );

    for (const column of [
      "l.waterfront",
      "l.has_pool",
      "l.has_fireplace",
      "l.has_basement",
    ]) {
      expect(text).toContain(
        `lower(btrim(coalesce(${column}::text, ''))) in ('true', 't', 'yes', 'y', '1')`,
      );
    }
  });
});

describe("getListingFacets", () => {
  it("maps cached aggregate counts and computes them in one grouped query", async () => {
    query.mockResolvedValue([
      {
        total_count: 588,
        sale_count: 501,
        rent_count: 87,
        house_count: 281,
        condo_count: 41,
        commercial_count: 134,
        land_count: 132,
        open_house_count: 23,
        areas: [
          { name: "St. John's", count: 281 },
          { name: "Mount Pearl", count: 41 },
          { name: "Paradise", count: 134 },
          { name: "CBS", count: 132 },
        ],
      },
    ]);

    await expect(getListingFacets()).resolves.toEqual({
      total: 588,
      forSale: 501,
      forRent: 87,
      house: 281,
      condo: 41,
      commercial: 134,
      land: 132,
      openHouses: 23,
      areas: [
        { name: "St. John's", count: 281 },
        { name: "Mount Pearl", count: 41 },
        { name: "Paradise", count: 134 },
        { name: "CBS", count: 132 },
      ],
    });

    expect(query).toHaveBeenCalledOnce();
    expect(query.mock.calls[0][0]).toContain("group by grouping sets");
    expect(query.mock.calls[0][0]).toContain("'conceptionbaysouth', 'cbs', 'CBS', 4");
    expect(query.mock.calls[0][0]).toContain("where is_total = 0 and area_key is not null");
    expect(query.mock.calls[0][0]).toContain(
      "(nullif(next_open_house::text, '')::jsonb)->>'date' >= $1",
    );
    expect(query.mock.calls[0][1]).toEqual(["2026-03-16"]);
  });
});
