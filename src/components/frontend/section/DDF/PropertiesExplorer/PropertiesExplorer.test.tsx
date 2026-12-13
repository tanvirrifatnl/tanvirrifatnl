import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_FILTERS, type PropertyFacets } from "@/lib/properties/query";
import PropertiesExplorer from "./PropertiesExplorer";

const facets: PropertyFacets = {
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
};

const mockFetch = vi.fn();

beforeEach(() => {
  mockFetch.mockReset();
  mockFetch.mockResolvedValue({
    ok: true,
    json: async () => ({ properties: [], hasNextPage: false }),
  });
  vi.stubGlobal("fetch", mockFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PropertiesExplorer", () => {
  it("shows inventory counts and applies city and open-house filters", async () => {
    render(
      <PropertiesExplorer
        initialFilters={DEFAULT_FILTERS}
        initialProperties={[]}
        initialHasNext={false}
        facets={facets}
      />,
    );

    expect(
      screen.getByRole("option", { name: "All cities · 588" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("option", { name: "St. John's · 281" }),
    ).toBeTruthy();
    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual([
      "All cities · 588",
      "St. John's · 281",
      "Mount Pearl · 41",
      "Paradise · 134",
      "CBS · 132",
    ]);
    expect(
      screen.getByRole("radio", { name: "Recommended" }).getAttribute(
        "aria-checked",
      ),
    ).toBe("true");
    expect(screen.getByRole("radio", { name: /For sale\s*501/ })).toBeTruthy();

    fireEvent.change(screen.getByRole("combobox", { name: "City" }), {
      target: { value: "St. John's" },
    });
    await waitFor(() => expect(mockFetch).toHaveBeenCalledOnce());

    fireEvent.click(screen.getByRole("checkbox", { name: /Open houses/ }));
    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));

    const url = new URL(
      String(mockFetch.mock.calls[1][0]),
      window.location.origin,
    );
    expect(url.searchParams.get("area")).toBe("St. John's");
    expect(url.searchParams.get("openHouse")).toBe("true");
    expect(screen.getByText("23")).toBeTruthy();
  });
});
