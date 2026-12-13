import { describe, expect, it } from "vitest";
import {
  activeFilterCount,
  buildDDFQuery,
  DEFAULT_FILTERS,
  filtersFromRecord,
  filtersToSearchParams,
  NL_PROVINCE_FILTER,
} from "./query";

describe("buildDDFQuery", () => {
  it("uses recommended listings as the default sort", () => {
    expect(DEFAULT_FILTERS.sort).toBe("recommended");
    expect(filtersToSearchParams(DEFAULT_FILTERS).has("sort")).toBe(false);
  });

  it("keeps city searches constrained to Newfoundland and Labrador", () => {
    const filters = filtersFromRecord({ city: "St. John's" });
    const query = buildDDFQuery(filters, 1);

    expect(query.get("$filter")).toContain(NL_PROVINCE_FILTER);
    expect(query.get("$filter")).toContain("contains(City,'St. John''s')");
  });

  it("round-trips the area and upcoming open-house filters through the URL", () => {
    const filters = filtersFromRecord({
      area: "St. John's",
      openHouse: "true",
    });
    const params = filtersToSearchParams(filters);

    expect(params.get("area")).toBe("St. John's");
    expect(params.get("openHouse")).toBe("true");
    expect(activeFilterCount(filters)).toBe(2);
  });
});
