"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DDFCard } from "@/lib/ddf";
import { ddfCardToPropertyCard } from "@/components/frontend/ui/PropertyCard/DDFCardToPropertyCard";
import PropertyCard from "@/components/frontend/ui/PropertyCard/PropertyCard";
import Container from "@/components/frontend/layout/Container";
import Button from "@/components/frontend/ui/Button";
import {
  DEFAULT_FILTERS,
  activeFilterCount,
  filtersToSearchParams,
  type PropertyFilters,
  type PropertyFacets,
} from "@/lib/properties/query";
import FilterPanel, { KIND_OPTIONS, formatPrice } from "./FilterPanel";
import styles from "./PropertiesExplorer.module.css";

type Props = {
  initialFilters: PropertyFilters;
  initialProperties: DDFCard[];
  initialHasNext: boolean;
  facets: PropertyFacets;
};

type Status = "idle" | "loading" | "loadingMore" | "error";
type Chip = { key: string; label: string; reset: Partial<PropertyFilters> };
type PageData = { properties: DDFCard[]; hasNextPage: boolean };
type Prefetch = { key: string; promise: Promise<PageData>; createdAt: number };

const PREFETCH_TTL_MS = 60_000;
const WARM_DELAY_MS = 800;
const MAX_EMPTY_HOPS = 3;
const TYPING_COMMIT_MS = 400;
const CONTROL_COMMIT_MS = 150;

function parsePropertyResponse(value: unknown): PageData | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (!Array.isArray(v.properties)) return null;
  return {
    properties: v.properties as DDFCard[],
    hasNextPage: v.hasNextPage === true,
  };
}

function buildPageKey(filters: PropertyFilters, pageNumber: number) {
  const params = filtersToSearchParams(filters);
  params.set("page", String(pageNumber));
  return params.toString();
}

async function requestPage(key: string): Promise<PageData> {
  const res = await fetch(`/api/properties?${key}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  const raw: unknown = await res.json();
  const data = parsePropertyResponse(raw);
  if (!data) throw new Error("Unexpected listings response.");
  return data;
}

function buildChips(f: PropertyFilters): Chip[] {
  const chips: Chip[] = [];
  if (f.q) chips.push({ key: "q", label: `“${f.q}”`, reset: { q: "" } });
  if (f.city) chips.push({ key: "city", label: `in “${f.city}”`, reset: { city: "" } });
  if (f.area) chips.push({ key: "area", label: `in ${f.area}`, reset: { area: "" } });
  if (f.openHouse) {
    chips.push({
      key: "openHouse",
      label: "Open houses",
      reset: { openHouse: false },
    });
  }

  if (f.listingType) {
    chips.push({
      key: "listing",
      label: f.listingType === "for_sale" ? "For sale" : "For rent",
      reset: { listingType: "", minPrice: null, maxPrice: null },
    });
  }

  if (f.minPrice !== null || f.maxPrice !== null) {
    const suffix = f.listingType === "for_rent" ? "/mo" : "";
    const lo = f.minPrice === null ? "Any" : formatPrice(f.minPrice) + suffix;
    const hi = f.maxPrice === null ? "Any" : formatPrice(f.maxPrice) + suffix;
    chips.push({
      key: "price",
      label: `${lo} – ${hi}`,
      reset: { minPrice: null, maxPrice: null },
    });
  }

  if (f.minSqft !== null || f.maxSqft !== null) {
    const lo = f.minSqft === null ? "Any" : `${f.minSqft} sqft`;
    const hi = f.maxSqft === null ? "Any" : `${f.maxSqft} sqft`;
    chips.push({
      key: "sqft",
      label: `${lo} – ${hi}`,
      reset: { minSqft: null, maxSqft: null },
    });
  }

  if (f.beds !== null) chips.push({ key: "beds", label: `${f.beds}+ beds`, reset: { beds: null } });
  if (f.baths !== null) chips.push({ key: "baths", label: `${f.baths}+ baths`, reset: { baths: null } });

  if (f.type) {
    const label = KIND_OPTIONS.find((o) => o.value === f.type)?.label ?? f.type;
    chips.push({ key: "type", label, reset: { type: "" } });
  }

  if (f.waterfront) chips.push({ key: "waterfront", label: "Waterfront", reset: { waterfront: false } });
  if (f.hasBasement) chips.push({ key: "basement", label: "Basement", reset: { hasBasement: false } });
  if (f.hasPool) chips.push({ key: "pool", label: "Pool", reset: { hasPool: false } });
  if (f.hasFireplace) chips.push({ key: "fireplace", label: "Fireplace", reset: { hasFireplace: false } });

  return chips;
}

export default function PropertiesExplorer({
  initialFilters,
  initialProperties,
  initialHasNext,
  facets,
}: Props) {
  const [applied, setApplied] = useState<PropertyFilters>(initialFilters);
  const [draft, setDraft] = useState<PropertyFilters>(initialFilters);
  const [items, setItems] = useState<DDFCard[]>(initialProperties);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(initialHasNext);
  const [status, setStatus] = useState<Status>("idle");
  const [mobileOpen, setMobileOpen] = useState(false);

  const requestId = useRef(0);
  const interacted = useRef(false);
  const prefetchRef = useRef<Prefetch | null>(null);
  const draftRef = useRef<PropertyFilters>(initialFilters);
  const commitTimer = useRef<number | null>(null);

  const fetchPage = useCallback(
    (filters: PropertyFilters, pageNumber: number): Promise<PageData> => {
      const key = buildPageKey(filters, pageNumber);
      const pre = prefetchRef.current;
      if (pre && pre.key === key) {
        prefetchRef.current = null;
        if (Date.now() - pre.createdAt < PREFETCH_TTL_MS) return pre.promise;
      }
      return requestPage(key);
    },
    [],
  );

  const startPrefetch = useCallback(
    (filters: PropertyFilters, pageNumber: number) => {
      const key = buildPageKey(filters, pageNumber);
      const existing = prefetchRef.current;
      if (existing && existing.key === key && Date.now() - existing.createdAt < PREFETCH_TTL_MS) {
        return;
      }
      const entry: Prefetch = { key, promise: requestPage(key), createdAt: Date.now() };
      prefetchRef.current = entry;
      entry.promise.catch(() => {
        if (prefetchRef.current === entry) prefetchRef.current = null;
      });
    },
    [],
  );

  const load = useCallback(
    async (filters: PropertyFilters, pageNumber: number, append: boolean): Promise<void> => {
      interacted.current = true;
      const id = ++requestId.current;
      setStatus(append ? "loadingMore" : "loading");
      try {
        let currentPage = pageNumber;
        let hops = 0;
        let data = await fetchPage(filters, currentPage);
        if (id !== requestId.current) return;

        while (data.properties.length === 0 && data.hasNextPage && hops < MAX_EMPTY_HOPS) {
          currentPage += 1;
          hops += 1;
          data = await fetchPage(filters, currentPage);
          if (id !== requestId.current) return;
        }

        setItems((prev) => {
          if (!append) return data.properties;
          const seen = new Set(prev.map((p) => p.listingKey));
          return [...prev, ...data.properties.filter((p) => !seen.has(p.listingKey))];
        });
        setPage(currentPage);
        setHasNext(data.hasNextPage);
        setStatus("idle");

        if (data.hasNextPage) startPrefetch(filters, currentPage + 1);
      } catch (error) {
        if (id === requestId.current) {
          console.error("[PropertiesExplorer] load failed", error);
          setStatus("error");
        }
      }
    },
    [fetchPage, startPrefetch],
  );

  const cancelPendingCommit = useCallback(() => {
    if (commitTimer.current !== null) {
      window.clearTimeout(commitTimer.current);
      commitTimer.current = null;
    }
  }, []);

  const commit = useCallback(
    (next: PropertyFilters) => {
      cancelPendingCommit();
      interacted.current = true;
      prefetchRef.current = null;
      draftRef.current = next;
      setDraft(next);
      setApplied(next);
      const qs = filtersToSearchParams(next).toString();
      window.history.replaceState(null, "", qs ? `/properties?${qs}` : "/properties");
      setItems([]);
      setPage(1);
      void load(next, 1, false);
    },
    [cancelPendingCommit, load],
  );

  const updateDraft = useCallback(
    (patch: Partial<PropertyFilters>) => {
      const next = { ...draftRef.current, ...patch };
      draftRef.current = next;
      setDraft(next);
      cancelPendingCommit();

      const typing = ["q", "city", "minSqft", "maxSqft"].some((k) => k in patch);

      commitTimer.current = window.setTimeout(
        () => {
          commitTimer.current = null;
          commit(next);
        },
        typing ? TYPING_COMMIT_MS : CONTROL_COMMIT_MS,
      );
    },
    [cancelPendingCommit, commit],
  );

  const resetAll = useCallback(() => commit(DEFAULT_FILTERS), [commit]);

  const loadMore = useCallback(() => {
    cancelPendingCommit();
    void load(applied, page + 1, true);
  }, [cancelPendingCommit, load, applied, page]);

  const reload = () => {
    if (items.length) loadMore();
    else void load(applied, 1, false);
  };

  useEffect(() => () => cancelPendingCommit(), [cancelPendingCommit]);

  // Reset internal state when the parent ships a different filter set
  // (e.g. user clicked a <Link href="/properties?q=..."> elsewhere).
  // Compare by serialised key so we only reset on a real filter change,
  // not on every parent re-render.
  const initialKey = filtersToSearchParams(initialFilters).toString();
  const lastInitKey = useRef(initialKey);
  useEffect(() => {
    if (lastInitKey.current === initialKey) return;
    lastInitKey.current = initialKey;

    cancelPendingCommit();
    requestId.current += 1; // discard any in-flight response
    interacted.current = false;
    prefetchRef.current = null;
    draftRef.current = initialFilters;

    setApplied(initialFilters);
    setDraft(initialFilters);
    setItems(initialProperties);
    setPage(1);
    setHasNext(initialHasNext);
    setStatus("idle");
  }, [
    initialKey,
    initialFilters,
    initialProperties,
    initialHasNext,
    cancelPendingCommit,
  ]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!initialHasNext) return;
    const timer = setTimeout(() => {
      if (!interacted.current) startPrefetch(initialFilters, 2);
    }, WARM_DELAY_MS);
    return () => clearTimeout(timer);
  }, [initialFilters, initialHasNext, startPrefetch]);

  const chips = buildChips(applied);
  const noun = applied.listingType === "for_rent" ? "rentals" : "homes";
  const count = items.length;
  const filterCount = activeFilterCount(applied);
  const countLabel =
    status === "loading" && count === 0
      ? "Searching…"
      : count
        ? `Showing ${count}${hasNext ? "+" : ""} ${noun}`
        : "";

  return (
    <section className={styles.section}>
      <Container>
        <div className={styles.layout}>
          <FilterPanel
            open={mobileOpen}
            draft={draft}
            onChange={updateDraft}
            onReset={resetAll}
            onClose={() => setMobileOpen(false)}
            facets={facets}
          />

          <div className={styles.results}>
            <header className={styles.toolbar}>
              <div>
                <p className={styles.eyebrow}>Properties</p>
                <h1 className={styles.title}>Find your next home</h1>
                <p className={styles.count} aria-live="polite">
                  {countLabel}
                </p>
              </div>

              <div className={styles.toolbarSide}>
                <div
                  className={`${styles.inventoryControls} ${
                    mobileOpen ? styles.inventoryControlsHidden : ""
                  }`}
                >
                  <div className={styles.areaField}>
                    <label htmlFor="area-filter" className={styles.label}>
                      City
                    </label>
                    <select
                      id="area-filter"
                      className={styles.areaSelect}
                      value={draft.area}
                      onChange={(event) =>
                        updateDraft({ area: event.target.value })
                      }
                    >
                      <option value="">
                        All cities · {facets.total.toLocaleString("en-CA")}
                      </option>
                      {facets.areas.map((area) => (
                        <option key={area.name} value={area.name}>
                          {area.name} · {area.count.toLocaleString("en-CA")}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className={styles.openHouseToggle}>
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      checked={draft.openHouse}
                      onChange={(event) =>
                        updateDraft({ openHouse: event.target.checked })
                      }
                    />
                    <span>Open houses</span>
                    <span className={styles.openHouseCount}>
                      {facets.openHouses.toLocaleString("en-CA")}
                    </span>
                  </label>
                </div>

                <div className={styles.toolbarActions}>
                  <Button
                    variant="outline"
                    className={styles.filterToggle}
                    onClick={() => setMobileOpen(true)}
                    aria-controls="property-filters"
                    aria-expanded={mobileOpen}
                    leftIcon={
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                      </svg>
                    }
                    rightIcon={
                      filterCount > 0 ? (
                        <span className={styles.badge}>{filterCount}</span>
                      ) : undefined
                    }
                  >
                    Filters
                  </Button>
                </div>
              </div>
            </header>

            {chips.length > 0 && (
              <div className={styles.chips}>
                {chips.map((chip) => (
                  <span key={chip.key} className={styles.chip}>
                    {chip.label}
                    <button
                      type="button"
                      className={styles.chipRemove}
                      aria-label={`Remove ${chip.label} filter`}
                      onClick={() => commit({ ...applied, ...chip.reset })}
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </button>
                  </span>
                ))}
                <Button variant="ghost" size="sm" onClick={resetAll}>
                  Clear all
                </Button>
              </div>
            )}

            {status === "error" && (
              <div role="alert" className={styles.notice}>
                <span>We couldn’t load listings right now.</span>
                <Button variant="secondary" size="sm" onClick={reload}>
                  Try again
                </Button>
              </div>
            )}

            {status === "error" && count === 0 ? null : count === 0 &&
              status === "loading" ? (
              <div className={styles.grid} aria-hidden="true">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className={styles.skeleton} />
                ))}
              </div>
            ) : count === 0 ? (
              <div className={styles.empty}>
                <h2>No matching properties</h2>
                <p>Try widening the price range or removing a filter.</p>
                <Button variant="primary" onClick={resetAll}>
                  Clear all filters
                </Button>
              </div>
            ) : (
              <div className={styles.grid}>
                {items.map((property) => (
                  <PropertyCard
                    key={property.listingKey}
                    property={ddfCardToPropertyCard(property)}
                    href={`/properties/${encodeURIComponent(property.listingKey)}`}
                  />
                ))}
              </div>
            )}

            {count > 0 && (
              <div className={styles.loadMoreRow}>
                {hasNext ? (
                  <Button
                    variant="secondary"
                    onClick={loadMore}
                    isLoading={status === "loadingMore"}
                    disabled={status !== "idle"}
                  >
                    Load more
                  </Button>
                ) : (
                  <p className={styles.hint}>
                    You’ve reached the end of the results.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
