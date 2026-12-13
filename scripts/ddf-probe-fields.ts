import { ddfFetch } from "../src/lib/ddf";

type R = Record<string, unknown>;
type Resp = { value?: R[]; "@odata.count"?: number };

const NL = "Newfoundland & Labrador";
const qs = (o: Record<string, string>) => new URLSearchParams(o).toString();
const recent = new Date(Date.now() - 30 * 86400000).toISOString().replace(/\.\d{3}Z$/, ".00Z");

async function main() {
  // Full record: which keys exist, and what Media objects look like.
  const one = await ddfFetch<Resp>(`/Property?${qs({ $top: "1", $filter: `StateOrProvince eq '${NL}'` })}`);
  const raw = one.value?.[0] ?? {};
  const keys = Object.keys(raw).sort();
  console.log("FIELD COUNT", keys.length);
  console.log("FIELDS", keys.join(", "));
  for (const k of [
    "OriginalEntryTimestamp",
    "ModificationTimestamp",
    "PhotoChangeTimestamp",
    "PhotosChangeTimestamp",
    "InternetAddressDisplayYN",
    "InternetEntireListingDisplayYN",
    "WaterfrontFeatures",
    "PoolFeatures",
    "FireplaceFeatures",
    "Basement",
    "ListOfficeKey",
    "Latitude",
    "Longitude",
    "MapCoordinateVerifiedYN",
  ]) {
    console.log(`FIELD ${k} =`, JSON.stringify(raw[k]));
  }
  const media = raw.Media as R[] | undefined;
  console.log("MEDIA COUNT", media?.length ?? 0);
  console.log("MEDIA KEYS", media?.[0] ? Object.keys(media[0]).sort().join(", ") : "n/a");
  console.log("MEDIA SAMPLE", JSON.stringify(media?.[0]));

  // Can we filter on nested Media/ModificationTimestamp?
  for (const expr of [
    `Media/any(m: m/ModificationTimestamp gt ${recent})`,
    `Media/any(m: m/MediaCategory eq 'Property Photo')`,
  ]) {
    try {
      const r = await ddfFetch<Resp>(`/Property?${qs({ $top: "1", $count: "true", $filter: expr })}`);
      console.log(`NESTED OK  ${expr} => count=${r["@odata.count"]}`);
    } catch (e) {
      console.log(`NESTED FAIL ${expr} => ${e instanceof Error ? e.message : e}`);
    }
  }

  // OpenHouse future volume + field names.
  const oh = await ddfFetch<Resp>(`/OpenHouse?${qs({ $top: "1", $count: "true", $filter: `OpenHouseDate ge ${new Date().toISOString().slice(0, 10)}` })}`);
  console.log("OPEN HOUSE FUTURE COUNT", oh["@odata.count"]);
  const ohRow = oh.value?.[0] ?? {};
  console.log("OPEN HOUSE FIELDS", Object.keys(ohRow).sort().join(", "));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
