import { DDF_FILTER_CHUNK, ddfFetch } from "../ddf";
import { NL_PROVINCE_FILTER } from "../properties/query";

type Raw = Record<string, unknown>;

type ODataPage = {
  value?: Raw[];
  "@odata.nextLink"?: string;
};

export type FetchDDFPage = (path: string) => Promise<ODataPage>;

type FetchOptions = {
  fetchPage?: FetchDDFPage;
  batchSize?: number;
};

export type ChangedProperties = {
  replicationKeyCount: number;
  photoKeyCount: number;
  properties: Raw[];
};

const PAGE_SIZE = 100;
const MAX_FEED_KEYS = 10_000;
const fetchDDFPage: FetchDDFPage = (path) => ddfFetch<ODataPage>(path);

function assertValidTimestamp(timestamp: string): void {
  if (!Number.isFinite(Date.parse(timestamp))) {
    throw new Error(`Invalid DDF replication timestamp: ${timestamp}`);
  }
}

async function fetchAll(
  path: string,
  fetchPage: FetchDDFPage,
  maxRows?: number,
): Promise<Raw[]> {
  const rows: Raw[] = [];
  let next: string | undefined = path;
  while (next) {
    const page = await fetchPage(next);
    if (!Array.isArray(page.value)) {
      throw new Error(`DDF response for ${next} did not contain a value array.`);
    }
    if (maxRows !== undefined && rows.length + page.value.length > maxRows) {
      throw new Error(
        `DDF response for ${path} exceeded ${maxRows} records; verify the destination's Province filter.`,
      );
    }
    for (const row of page.value) rows.push(row);
    next = page["@odata.nextLink"];
  }
  return rows;
}

function listingKeys(rows: Raw[], source: string): string[] {
  return rows.map((row) => {
    if (typeof row.ListingKey !== "string" || row.ListingKey.length === 0) {
      throw new Error(`${source} returned a record without a ListingKey.`);
    }
    return row.ListingKey;
  });
}

function odataString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function queryPath(path: string, query: Record<string, string>): string {
  return `${path}?${new URLSearchParams(query).toString()}`;
}

export async function fetchReplicationMasterKeys(
  options: Pick<FetchOptions, "fetchPage"> = {},
): Promise<Set<string>> {
  const fetchPage = options.fetchPage ?? fetchDDFPage;
  const rows = await fetchAll(
    "/Property/PropertyReplication()",
    fetchPage,
    MAX_FEED_KEYS,
  );
  return new Set(listingKeys(rows, "PropertyReplication master list"));
}

export async function fetchChangedProperties(
  replicationSince: string,
  photosSince: string,
  options: FetchOptions = {},
): Promise<ChangedProperties> {
  assertValidTimestamp(replicationSince);
  assertValidTimestamp(photosSince);

  const fetchPage = options.fetchPage ?? fetchDDFPage;
  const batchSize = options.batchSize ?? DDF_FILTER_CHUNK;
  if (!Number.isInteger(batchSize) || batchSize < 1) {
    throw new Error("DDF listing-key batch size must be a positive integer.");
  }

  const replicationRows = await fetchAll(
    queryPath("/Property/PropertyReplication()", {
      $filter: `ModificationTimestamp gt ${replicationSince}`,
    }),
    fetchPage,
    MAX_FEED_KEYS,
  );
  const photoRows = await fetchAll(
    queryPath("/Property", {
      $select: "ListingKey",
      $filter: `${NL_PROVINCE_FILTER} and PhotosChangeTimestamp gt ${photosSince}`,
      $orderby: "ListingKey asc",
      $top: String(PAGE_SIZE),
    }),
    fetchPage,
    MAX_FEED_KEYS,
  );

  const replicationKeys = new Set(
    listingKeys(replicationRows, "PropertyReplication delta"),
  );
  const photoKeys = new Set(listingKeys(photoRows, "Photo-change query"));
  const keys = [...new Set([...replicationKeys, ...photoKeys])];
  if (keys.length > MAX_FEED_KEYS) {
    throw new Error(
      `DDF returned more than ${MAX_FEED_KEYS} changed listing keys; verify the destination's Province filter.`,
    );
  }
  const details = new Map<string, Raw>();

  for (let i = 0; i < keys.length; i += batchSize) {
    const batch = keys.slice(i, i + batchSize);
    const allowedKeys = new Set(batch);
    const filter = `${NL_PROVINCE_FILTER} and ListingKey in (${batch.map(odataString).join(",")})`;
    const rows = await fetchAll(
      queryPath("/Property", {
        $filter: filter,
        $orderby: "ListingKey asc",
        $top: String(PAGE_SIZE),
      }),
      fetchPage,
    );

    for (const row of rows) {
      if (typeof row.ListingKey !== "string") {
        throw new Error("DDF property details returned a record without a ListingKey.");
      }
      if (allowedKeys.has(row.ListingKey)) details.set(row.ListingKey, row);
    }
  }

  return {
    replicationKeyCount: replicationKeys.size,
    photoKeyCount: photoKeys.size,
    properties: [...details.values()],
  };
}
