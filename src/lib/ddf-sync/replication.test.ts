import { describe, expect, it } from "vitest";
import {
  fetchChangedProperties,
  fetchReplicationMasterKeys,
  type FetchDDFPage,
} from "./replication";

describe("DDF replication sync helpers", () => {
  it("merges replication and photo keys, then fetches NL details in bounded batches", async () => {
    const requests: string[] = [];
    const fetchPage: FetchDDFPage = async (path) => {
      requests.push(path);
      const url = new URL(path, "https://ddf.test");
      const filter = url.searchParams.get("$filter") ?? "";

      if (url.pathname.endsWith("/PropertyReplication()")) {
        return {
          value: [{ ListingKey: "NL-1" }, { ListingKey: "NL-2" }],
        };
      }
      if (filter.includes("PhotosChangeTimestamp")) {
        return { value: [{ ListingKey: "NL-2" }, { ListingKey: "NL-3" }] };
      }
      if (filter.includes("ListingKey in")) {
        const keys = [...filter.matchAll(/'((?:[^']|'')*)'/g)].map((match) =>
          match[1].replace(/''/g, "'"),
        );
        return { value: keys.map((ListingKey) => ({ ListingKey })) };
      }
      throw new Error(`Unexpected DDF request: ${path}`);
    };

    const result = await fetchChangedProperties(
      "2026-11-30T00:00:00.000Z",
      "2026-11-30T00:00:00.000Z",
      { fetchPage, batchSize: 2 },
    );

    expect(result.replicationKeyCount).toBe(2);
    expect(result.photoKeyCount).toBe(2);
    expect(result.properties.map((row) => row.ListingKey).sort()).toEqual([
      "NL-1",
      "NL-2",
      "NL-3",
    ]);

    const replicationRequest = requests.find((path) =>
      new URL(path, "https://ddf.test").pathname.endsWith(
        "/PropertyReplication()",
      ),
    );
    const replicationFilter = replicationRequest
      ? new URL(replicationRequest, "https://ddf.test").searchParams.get(
          "$filter",
        )
      : null;
    expect(replicationFilter).toBe(
      "ModificationTimestamp gt 2026-11-30T00:00:00.000Z",
    );
    const photoRequest = requests.find((path) =>
      new URL(path, "https://ddf.test").searchParams
        .get("$filter")
        ?.includes("PhotosChangeTimestamp"),
    );
    const photoFilter = photoRequest
      ? new URL(photoRequest, "https://ddf.test").searchParams.get("$filter")
      : null;
    expect(photoFilter).toContain(
      "PhotosChangeTimestamp gt 2026-11-30T00:00:00.000Z",
    );

    const detailRequests = requests.filter((path) =>
      new URL(path, "https://ddf.test").searchParams
        .get("$filter")
        ?.includes("ListingKey in"),
    );
    expect(detailRequests).toHaveLength(2);
    expect(
      detailRequests.every((path) =>
        new URL(path, "https://ddf.test")
          .searchParams.get("$filter")
          ?.includes("StateOrProvince eq 'Newfoundland & Labrador'"),
      ),
    ).toBe(true);
  });

  it("follows master-list pages and returns unique listing keys", async () => {
    const requests: string[] = [];
    const fetchPage: FetchDDFPage = async (path) => {
      requests.push(path);
      if (requests.length === 1) {
        return {
          value: [{ ListingKey: "NL-1" }, { ListingKey: "NL-1" }],
          "@odata.nextLink":
            "https://ddf.test/odata/v1/Property/PropertyReplication()?skip=2",
        };
      }
      return { value: [{ ListingKey: "NL-2" }] };
    };

    const keys = await fetchReplicationMasterKeys({ fetchPage });

    expect(keys).toEqual(new Set(["NL-1", "NL-2"]));
    expect(requests[0]).toBe("/Property/PropertyReplication()");
    expect(requests[0]).not.toContain("$top");
  });

  it("surfaces malformed replication responses instead of advancing sync state", async () => {
    await expect(
      fetchReplicationMasterKeys({
        fetchPage: async () => ({}),
      }),
    ).rejects.toThrow("did not contain a value array");
  });

  it("refuses an unexpectedly broad master list before reconciliation can delete data", async () => {
    await expect(
      fetchReplicationMasterKeys({
        fetchPage: async () => ({
          value: Array.from({ length: 10_001 }, (_, index) => ({
            ListingKey: `KEY-${index}`,
          })),
        }),
      }),
    ).rejects.toThrow("verify the destination's Province filter");
  });
});
