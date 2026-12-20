import { describe, expect, it, vi } from "vitest";
import {
  fetchUpcomingOpenHouses,
  OPEN_HOUSE_UPDATE_SQL,
} from "./open-houses";

describe("fetchUpcomingOpenHouses", () => {
  it("updates the deployed text column without comparing text to jsonb", () => {
    expect(OPEN_HOUSE_UPDATE_SQL).toContain(
      "set next_open_house = data.value",
    );
    expect(OPEN_HOUSE_UPDATE_SQL).toContain(
      "l.next_open_house is distinct from data.value",
    );
    expect(OPEN_HOUSE_UPDATE_SQL).not.toContain("data.value::jsonb");
  });

  it("requests only the supplied listing keys in bounded batches", async () => {
    const listingKeys = Array.from({ length: 21 }, (_, index) => `NL-${index}`);
    const fetchPage = vi.fn(async (_path: string) => ({ value: [] }));

    await fetchUpcomingOpenHouses(listingKeys, {
      now: new Date("2026-11-30T12:00:00.000Z"),
      fetchPage,
    });

    expect(fetchPage).toHaveBeenCalledTimes(2);
    const firstFilter = new URLSearchParams(
      fetchPage.mock.calls[0][0].split("?")[1],
    ).get("$filter");
    const secondFilter = new URLSearchParams(
      fetchPage.mock.calls[1][0].split("?")[1],
    ).get("$filter");
    expect(firstFilter).toContain(
      `ListingKey in (${listingKeys.slice(0, 20).map((key) => `'${key}'`).join(",")})`,
    );
    expect(secondFilter).toContain("ListingKey in ('NL-20')");
    expect(firstFilter).toContain("OpenHouseDate ge 2026-11-30");
  });

  it("keeps the earliest upcoming active open house per known listing", async () => {
    const fetchPage = vi
      .fn()
      .mockResolvedValueOnce({
        "@odata.nextLink": "https://ddf.example/next",
        value: [
          {
            ListingKey: "NL-1",
            OpenHouseDate: "2026-12-02",
            OpenHouseStartTime: "14:00",
            OpenHouseEndTime: "15:00",
            OpenHouseStatus: "Active",
          },
          {
            ListingKey: "NL-1",
            OpenHouseDate: "2026-12-02",
            OpenHouseStartTime: "10:00",
            OpenHouseEndTime: "11:00",
            OpenHouseStatus: "Active",
          },
          {
            ListingKey: "NL-1",
            OpenHouseDate: "2026-12-01",
            OpenHouseStatus: "Cancelled",
          },
          {
            ListingKey: "NL-2",
            OpenHouseDate: "2026-12-03",
            OpenHouseStatus: "Ended",
          },
          {
            ListingKey: "OUTSIDE",
            OpenHouseDate: "2026-12-01",
            OpenHouseStatus: "Active",
          },
        ],
      })
      .mockResolvedValueOnce({
        value: [
          {
            ListingKey: "NL-1",
            OpenHouseDate: "2026-12-04",
            OpenHouseStatus: "Active",
          },
        ],
      });

    const result = await fetchUpcomingOpenHouses(["NL-1", "NL-2"], {
      now: new Date("2026-11-30T12:00:00.000Z"),
      fetchPage,
    });

    expect(fetchPage).toHaveBeenCalledTimes(2);
    expect(result.get("NL-1")).toEqual({
      date: "2026-12-02",
      start: "10:00",
      end: "11:00",
    });
    expect(result.has("NL-2")).toBe(false);
    expect(result.has("OUTSIDE")).toBe(false);
  });

  it("fails the sync batch when the DDF request fails", async () => {
    const fetchPage = vi.fn().mockRejectedValue(new Error("DDF unavailable"));

    await expect(
      fetchUpcomingOpenHouses(["NL-1"], { fetchPage }),
    ).rejects.toThrow("DDF unavailable");
  });
});
