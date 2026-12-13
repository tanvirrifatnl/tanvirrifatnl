/**
 * Phase 0 probe for the DDF -> Neon migration.
 *
 * Run with: npx tsx --env-file=.env scripts/ddf-probe.ts
 *
 * Reuses ddfFetch from src/lib/ddf.ts (token handling + retries). Every call is
 * run once; failures are reported, never fatal, so one bad probe does not hide
 * the others.
 */
import { ddfFetch } from "../src/lib/ddf";

const NL = "Newfoundland & Labrador";
const DAY = 86_400_000;
const recent = new Date(Date.now() - 30 * DAY)
  .toISOString()
  .replace(/\.\d{3}Z$/, ".00Z");
const future = new Date(Date.now() + 365 * DAY).toISOString().slice(0, 10);
const today = new Date().toISOString().slice(0, 10);

type OData<T> = {
  value?: T[];
  "@odata.count"?: number;
  "@odata.nextLink"?: string;
};

type ProbeReport = {
  name: string;
  method: string;
  ok: boolean;
  status: string;
  elapsedMs: number;
  detail?: unknown;
  error?: string;
};

const reports: ProbeReport[] = [];
const log = (...args: unknown[]) => console.log(...args);

const summarize = (value: unknown) =>
  Array.isArray(value)
    ? `array(${value.length})`
    : value && typeof value === "object"
      ? Object.keys(value as object).slice(0, 25).join(", ")
      : String(value);

async function probe<T>(
  name: string,
  method: string,
  path: string,
): Promise<{ report: ProbeReport; data?: T }> {
  const started = Date.now();
  try {
    const data = await ddfFetch<T>(path);
    const elapsedMs = Date.now() - started;
    const bytes = Buffer.byteLength(JSON.stringify(data));
    const report: ProbeReport = {
      name,
      method,
      ok: true,
      status: "200",
      elapsedMs,
      detail: { bytes, nextLink: Boolean((data as OData<unknown>)?.["@odata.nextLink"]) },
    };
    reports.push(report);
    log(`\n[OK] ${name} (${elapsedMs} ms, ~${bytes} B)\n  GET ${path}`);
    return { report, data };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const report: ProbeReport = {
      name,
      method,
      ok: false,
      status: message.match(/\((\d{3})\)/)?.[1] ?? "error",
      elapsedMs: Date.now() - started,
      error: message,
    };
    reports.push(report);
    log(`\n[FAIL] ${name}\n  GET ${path}\n  ${message}`);
    return { report };
  }
}

const qs = (values: Record<string, string>) => new URLSearchParams(values).toString();
const filter = (clauses: string[]) => clauses.join(" and ");

async function main() {
  log(`DDF probe — ${new Date().toISOString()}`);
  log(`NL = "${NL}", recent = ${recent}\n`);

  // 1. Total NL count.
  const one = await probe<OData<Record<string, unknown>>>(
    "1. NL total count",
    "Property + $count",
    `/Property?${qs({
      $top: "1",
      $count: "true",
      $filter: `StateOrProvince eq '${NL}'`,
    })}`,
  );
  const nlCount = one.data?.["@odata.count"];
  log(`  => NL count = ${nlCount ?? "not returned"}`);

  // 2. Incremental strategy A: timestamp filter + orderby.
  const two = await probe<OData<Record<string, unknown>>>(
    "2. Strategy A (filter + orderby)",
    "Property",
    `/Property?${qs({
      $top: "3",
      $orderby: "ModificationTimestamp asc",
      $filter: filter([
        `StateOrProvince eq '${NL}'`,
        `ModificationTimestamp gt ${recent}`,
      ]),
    })}`,
  );
  const sample = two.data?.value?.[0];
  log(
    `  => first record keys: ${sample ? summarize(sample) : "n/a"}`,
  );
  if (sample) {
    log(
      `  => ListingKey=${String(sample.ListingKey)} ModificationTimestamp=${String(sample.ModificationTimestamp)} StandardStatus=${String(sample.StandardStatus)} DisplayYN=${String(sample.InternetEntireListingDisplayYN)}`,
    );
  }

  // 3. Heavy full-record page (no $select), to estimate sync duration.
  const three = await probe<OData<Record<string, unknown>>>(
    "3. Full records, 100/page",
    "Property",
    `/Property?${qs({
      $top: "100",
      $orderby: "ModificationTimestamp asc",
      $filter: `StateOrProvince eq '${NL}'`,
    })}`,
  );
  log(`  => records returned: ${three.data?.value?.length ?? 0}`);

  // 4. Replication endpoint shape.
  const four = await probe<OData<Record<string, unknown>>>(
    "4a. PropertyReplication()",
    "Property",
    `/Property/PropertyReplication()?${qs({ $top: "5" })}`,
  );
  log(
    `  => first: ${four.data?.value?.[0] ? JSON.stringify(four.data.value[0]) : "n/a"}`,
  );

  const fourB = process.env.PROBE_REPLICATION === "1"
    ? await probe<OData<Record<string, unknown>>>(
        "4b. PropertyReplication() + timestamp (no $top)",
        "Property",
        `/Property/PropertyReplication()?${qs({
          $filter: `ModificationTimestamp gt ${recent}`,
        })}`,
      )
    : { data: undefined };
  if (process.env.PROBE_REPLICATION === "1") {
    log(
      `  => records: ${fourB.data?.value?.length ?? 0}, nextLink: ${Boolean(fourB.data?.["@odata.nextLink"])}, first: ${fourB.data?.value?.[0] ? JSON.stringify(fourB.data.value[0]) : "n/a"}`,
    );
  }

  await probe<OData<Record<string, unknown>>>(
    "4c. PropertyReplication() + NL filter",
    "Property",
    `/Property/PropertyReplication()?${qs({
      $filter: `StateOrProvince eq '${NL}'`,
    })}`,
  );

  // 5. Detail fetch forms.
  const key = sample ? String(sample.ListingKey) : "";
  if (key) {
    const quoted = await probe<Record<string, unknown>>(
      "5a. Detail /Property('KEY')",
      "Property",
      `/Property('${key.replace(/'/g, "''")}')`,
    );
    const bare = await probe<Record<string, unknown>>(
      "5b. Detail /Property/KEY",
      "Property",
      `/Property/${encodeURIComponent(key)}`,
    );
    log(
      `  => quoted keys: ${quoted.data ? summarize(quoted.data) : "n/a"}; bare keys: ${bare.data ? summarize(bare.data) : "n/a"}`,
    );
  } else {
    log("\n[SKIP] 5. no sample key from probe 2");
  }

  // 6. OpenHouse filters.
  const sixA = await probe<OData<Record<string, unknown>>>(
    "6a. OpenHouse unfiltered",
    "OpenHouse",
    `/OpenHouse?${qs({ $top: "5" })}`,
  );
  log(
    `  => first: ${sixA.data?.value?.[0] ? JSON.stringify(sixA.data.value[0]) : "n/a"}`,
  );
  await probe<OData<Record<string, unknown>>>(
    "6b. OpenHouse + OpenHouseDate ge today",
    "OpenHouse",
    `/OpenHouse?${qs({
      $top: "5",
      $filter: `OpenHouseDate ge ${today}`,
    })}`,
  );
  await probe<OData<Record<string, unknown>>>(
    "6c. OpenHouse + ModificationTimestamp gt",
    "OpenHouse",
    `/OpenHouse?${qs({
      $top: "5",
      $filter: `ModificationTimestamp gt ${recent}`,
    })}`,
  );
  await probe<OData<Record<string, unknown>>>(
    "6d. OpenHouse + future date range",
    "OpenHouse",
    `/OpenHouse?${qs({
      $top: "5",
      $filter: filter([`OpenHouseDate ge ${today}`, `OpenHouseDate le ${future}`]),
    })}`,
  );

  // 7. Office + replication.
  const sevenA = await probe<OData<Record<string, unknown>>>(
    "7a. Office",
    "Office",
    `/Office?${qs({ $top: "2" })}`,
  );
  log(
    `  => first: ${sevenA.data?.value?.[0] ? JSON.stringify(sevenA.data.value[0]) : "n/a"}`,
  );
  await probe<OData<Record<string, unknown>>>(
    "7b. OfficeReplication() + key filter (no $top)",
    "Office",
    `/Office/OfficeReplication()?${qs({ $filter: "OfficeKey eq '19'" })}`,
  );

  // 8. Status distribution + hidden/Internet display behaviour.
  const eight = await probe<OData<Record<string, unknown>>>(
    "8a. 100 NL records, no display filter",
    "Property",
    `/Property?${qs({
      $top: "100",
      $filter: `StateOrProvince eq '${NL}'`,
      $select: "ListingKey,StandardStatus,InternetEntireListingDisplayYN,InternetAddressDisplayYN",
    })}`,
  );
  const rows = eight.data?.value ?? [];
  const statuses = new Map<string, number>();
  let hidden = 0;
  let addressHidden = 0;
  for (const row of rows) {
    const status = String(row.StandardStatus);
    statuses.set(status, (statuses.get(status) ?? 0) + 1);
    if (row.InternetEntireListingDisplayYN === false) hidden++;
    if (row.InternetAddressDisplayYN === false) addressHidden++;
  }
  log(
    `  => statuses: ${JSON.stringify(Object.fromEntries(statuses))}; InternetEntireListingDisplayYN=false: ${hidden}; InternetAddressDisplayYN=false: ${addressHidden}`,
  );

  // 9. Province string variants (counts).
  for (const [label, clause] of [
    ["and", `StateOrProvince eq 'Newfoundland and Labrador'`],
    ["startswith", `startswith(StateOrProvince,'Newfoundland')`],
  ] as const) {
    const variant = await probe<OData<Record<string, unknown>>>(
      `9. Province variant (${label})`,
      "Property",
      `/Property?${qs({ $top: "1", $count: "true", $filter: clause })}`,
    );
    log(`  => count = ${variant.data?.["@odata.count"] ?? "not returned"}`);
  }

  // 10. Is StandardStatus filterable? (existing code says no)
  await probe<OData<Record<string, unknown>>>(
    "10. StandardStatus filter",
    "Property",
    `/Property?${qs({ $top: "1", $filter: `StandardStatus eq 'Active'` })}`,
  );

  // 11. Fields the existing code says are not selectable.
  for (const field of ["BathroomsTotalDecimal", "PropertyType"]) {
    await probe<OData<Record<string, unknown>>>(
      `11. $select ${field}`,
      "Property",
      `/Property?${qs({ $top: "1", $select: `ListingKey,${field}` })}`,
    );
  }

  // 12. Photo-change signals + trimmed Media projection.
  const twelve = await probe<OData<Record<string, unknown>>>(
    "12. Media projection (valid fields)",
    "Property",
    `/Property?${qs({
      $top: "5",
      $select:
        "ListingKey,ModificationTimestamp,Media/MediaKey,Media/ModificationTimestamp,Media/MediaURL,Media/Order,Media/PreferredPhotoYN,Media/MediaCategory,Media/LongDescription",
      $filter: `StateOrProvince eq '${NL}'`,
    })}`,
  );
  for (const row of twelve.data?.value ?? []) {
    const media = row.Media as Record<string, unknown>[] | undefined;
    log(
      `  => ${String(row.ListingKey)}: media=${media?.length ?? 0}; sample=${JSON.stringify(media?.[0])}`,
    );
  }

  // 13. Explicit hidden-listing count (for deletion logic sanity).
  const hiddenProbe = await probe<OData<Record<string, unknown>>>(
    "13. NL hidden listings count",
    "Property",
    `/Property?${qs({
      $top: "1",
      $count: "true",
      $filter: `StateOrProvince eq '${NL}' and InternetEntireListingDisplayYN eq false`,
    })}`,
  );
  log(`  => hidden count = ${hiddenProbe.data?.["@odata.count"] ?? "not returned"}`);

  // 14. Replication unfiltered (master key list) — OPT-IN: national payload, ~120 s.
  if (process.env.PROBE_REPLICATION === "1") {
    const fourteen = await probe<OData<Record<string, unknown>>>(
      "14. PropertyReplication() unfiltered (no $top)",
      "Property",
      `/Property/PropertyReplication()`,
    );
    log(
      `  => records: ${fourteen.data?.value?.length ?? 0}, nextLink: ${Boolean(fourteen.data?.["@odata.nextLink"])}, first: ${fourteen.data?.value?.[0] ? JSON.stringify(fourteen.data.value[0]) : "n/a"}`,
    );
  }

  log("\n\n=== SUMMARY ===");
  for (const report of reports) {
    log(
      `${report.ok ? "OK  " : "FAIL"} ${report.status.padEnd(5)} ${String(report.elapsedMs).padStart(6)} ms  ${report.name}${report.error ? ` — ${report.error}` : ""}`,
    );
  }
  log("\n=== JSON ===");
  log(JSON.stringify({ nlCount, recent, reports }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
