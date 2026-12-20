import {
  dateKeyInTz,
  DDF_FILTER_CHUNK,
  ddfFetch,
} from "../ddf";

type OpenHouseRecord = Record<string, unknown>;

type OpenHousePage = {
  value?: OpenHouseRecord[];
  "@odata.nextLink"?: string;
};

export type NextOpenHouse = {
  date: string;
  start?: string;
  end?: string;
};

type FetchPage = (path: string) => Promise<OpenHousePage>;

const DAY_MS = 86_400_000;

export const OPEN_HOUSE_UPDATE_SQL = `update listings as l
  set next_open_house = data.value
  from unnest($1::text[], $2::text[]) as data(listing_key, value)
  where l.listing_key = data.listing_key
    and l.next_open_house is distinct from data.value`;

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function fetchUpcomingOpenHouses(
  listingKeys: readonly string[],
  options: { now?: Date; fetchPage?: FetchPage } = {},
): Promise<Map<string, NextOpenHouse>> {
  const keys = [...new Set(listingKeys.filter(Boolean))];
  const result = new Map<string, NextOpenHouse>();
  if (keys.length === 0) return result;

  const now = options.now ?? new Date();
  const today = dateKeyInTz(now);
  const future = dateKeyInTz(new Date(now.getTime() + 365 * DAY_MS));
  const allowedKeys = new Set(keys);
  const fetchPage =
    options.fetchPage ??
    ((path: string) => ddfFetch<OpenHousePage>(path));

  for (let i = 0; i < keys.length; i += DDF_FILTER_CHUNK) {
    const batch = keys.slice(i, i + DDF_FILTER_CHUNK);
    const filter = [
      `ListingKey in (${batch.map((key) => `'${key.replace(/'/g, "''")}'`).join(",")})`,
      `OpenHouseDate ge ${today}`,
      `OpenHouseDate le ${future}`,
    ].join(" and ");
    const query = new URLSearchParams({
      $select:
        "ListingKey,OpenHouseDate,OpenHouseStartTime,OpenHouseEndTime,OpenHouseStatus",
      $filter: filter,
      $top: "100",
    });
    let url: string | undefined = `/OpenHouse?${query.toString()}`;

    while (url) {
      const page = await fetchPage(url);
      for (const record of page.value ?? []) {
        const key = text(record.ListingKey);
        const date = text(record.OpenHouseDate).slice(0, 10);
        const start = text(record.OpenHouseStartTime);
        const end = text(record.OpenHouseEndTime);
        const status = text(record.OpenHouseStatus).toLowerCase();
        if (
          !allowedKeys.has(key) ||
          date < today ||
          date > future ||
          status === "cancelled" ||
          status === "ended"
        ) {
          continue;
        }

        const existing = result.get(key);
        if (
          !existing ||
          `${date}${start}` < `${existing.date}${existing.start ?? ""}`
        ) {
          result.set(key, { date, start, end });
        }
      }
      url = page["@odata.nextLink"];
    }
  }

  return result;
}
