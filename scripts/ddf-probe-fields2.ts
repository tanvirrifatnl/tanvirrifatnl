import { ddfFetch } from "../src/lib/ddf";

type R = Record<string, unknown>;
type Resp = { value?: R[]; "@odata.count"?: number; "@odata.nextLink"?: string };
const NL = "Newfoundland & Labrador";
const qs = (o: Record<string, string>) => new URLSearchParams(o).toString();
const recent = new Date(Date.now() - 30 * 86400000).toISOString().replace(/\.\d{3}Z$/, ".00Z");
const today = new Date().toISOString().slice(0, 10);
const plus = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

async function count(name: string, path: string) {
  try {
    const r = await ddfFetch<Resp>(path);
    console.log(`OK   ${name} => count=${r["@odata.count"] ?? "?"} value=${r.value?.length ?? 0} next=${Boolean(r["@odata.nextLink"])}`);
    return r;
  } catch (e) {
    console.log(`FAIL ${name} => ${e instanceof Error ? e.message : e}`);
  }
}

async function main() {
  await count(
    "NL: Modification OR Photos change (30d)",
    `/Property?${qs({
      $top: "100",
      $count: "true",
      $filter: `StateOrProvince eq '${NL}' and (ModificationTimestamp gt ${recent} or PhotosChangeTimestamp gt ${recent})`,
      $orderby: "ModificationTimestamp asc",
    })}`,
  );
  await count(
    "NL: Photos only (30d)",
    `/Property?${qs({
      $top: "1",
      $count: "true",
      $filter: `StateOrProvince eq '${NL}' and PhotosChangeTimestamp gt ${recent}`,
    })}`,
  );
  await count(
    "NL: all from epoch",
    `/Property?${qs({
      $top: "100",
      $count: "true",
      $filter: `StateOrProvince eq '${NL}' and ModificationTimestamp gt 1970-01-01T00:00:00.00Z`,
      $orderby: "ModificationTimestamp asc",
    })}`,
  );
  await count(
    "Key pass NL select",
    `/Property?${qs({
      $top: "100",
      $select: "ListingKey,StandardStatus,InternetEntireListingDisplayYN",
      $filter: `StateOrProvince eq '${NL}'`,
      $orderby: "ListingKey asc",
    })}`,
  );

  for (const days of [30, 60, 90, 365]) {
    await count(
      `OpenHouse next ${days}d`,
      `/OpenHouse?${qs({
        $top: "1",
        $count: "true",
        $filter: `OpenHouseDate ge ${today} and OpenHouseDate le ${plus(days)}`,
      })}`,
    );
  }

  // OpenHouse status values in a window.
  const oh = await ddfFetch<Resp>(
    `/OpenHouse?${qs({
      $top: "100",
      $filter: `OpenHouseDate ge ${today} and OpenHouseDate le ${plus(90)}`,
      $select: "ListingKey,OpenHouseDate,OpenHouseStartTime,OpenHouseEndTime,OpenHouseStatus",
    })}`,
  );
  const statuses = new Map<string, number>();
  for (const row of oh.value ?? []) {
    const s = String(row.OpenHouseStatus);
    statuses.set(s, (statuses.get(s) ?? 0) + 1);
  }
  console.log("OPENHOUSE STATUSES", JSON.stringify(Object.fromEntries(statuses)));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
