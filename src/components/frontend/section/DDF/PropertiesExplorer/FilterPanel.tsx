"use client";

import type { ReactNode } from "react";
import type {
  ListingType,
  PropertyFacets,
  PropertyFilters,
  PropertyKind,
  SortKey,
} from "@/lib/properties/query";
import styles from "./PropertiesExplorer.module.css";

const SALE_STEPS = [
  0, 100_000, 200_000, 300_000, 400_000, 500_000, 600_000, 700_000, 800_000,
  900_000, 1_000_000, 1_250_000, 1_500_000, 2_000_000, 3_000_000, 5_000_000,
  10_000_000,
];
const RENT_STEPS = [
  0, 500, 750, 1_000, 1_250, 1_500, 1_750, 2_000, 2_500, 3_000, 3_500, 4_000,
  5_000, 7_500, 10_000,
];

const currency = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  notation: "compact",
  maximumFractionDigits: 1,
});

export const formatPrice = (value: number) => currency.format(value);

const LISTING_OPTIONS: { label: string; value: ListingType }[] = [
  { label: "Any", value: "" },
  { label: "For sale", value: "for_sale" },
  { label: "For rent", value: "for_rent" },
];

export const KIND_OPTIONS: { label: string; value: PropertyKind }[] = [
  { label: "Any", value: "" },
  { label: "House", value: "Residential" },
  { label: "Condo", value: "Condo" },
  { label: "Commercial", value: "Commercial" },
  { label: "Land", value: "Land" },
];

const SORT_OPTIONS: { label: string; value: SortKey }[] = [
  { label: "Recommended", value: "recommended" },
  { label: "Newest", value: "newest" },
  { label: "Price ↑", value: "price_asc" },
  { label: "Price ↓", value: "price_desc" },
];

const BED_OPTIONS: { label: string; value: number | null }[] = [
  { label: "Any", value: null },
  ...[1, 2, 3, 4, 5].map((n) => ({ label: `${n}+`, value: n })),
];

const BATH_OPTIONS: { label: string; value: number | null }[] = [
  { label: "Any", value: null },
  ...[1, 2, 3, 4].map((n) => ({ label: `${n}+`, value: n })),
];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.field} role="group" aria-label={label}>
      <span className={styles.label}>{label}</span>
      {children}
    </div>
  );
}

function Segmented<T extends string | number | null>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { label: string; value: T; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className={styles.segmented} role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={active}
            className={`${styles.segment} ${active ? styles.segmentActive : ""}`}
            onClick={() => onChange(option.value)}
          >
            {option.label}
            {option.count !== undefined && (
              <span className={styles.segmentCount}>
                {option.count.toLocaleString("en-CA")}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

const indexOfStep = (steps: number[], value: number | null, fallback: number) => {
  if (value === null) return fallback;
  const index = steps.findIndex((step) => step >= value);
  return index === -1 ? steps.length - 1 : index;
};

function PriceRange({
  listingType,
  minPrice,
  maxPrice,
  onChange,
}: {
  listingType: ListingType;
  minPrice: number | null;
  maxPrice: number | null;
  onChange: (min: number | null, max: number | null) => void;
}) {
  const steps = listingType === "for_rent" ? RENT_STEPS : SALE_STEPS;
  const suffix = listingType === "for_rent" ? "/mo" : "";
  const last = steps.length - 1;
  const lo = indexOfStep(steps, minPrice, 0);
  const hi = indexOfStep(steps, maxPrice, last);
  const pct = (index: number) => (index / last) * 100;

  return (
    <div className={styles.rangeBlock}>
      <p className={styles.rangeValues}>
        <span>{lo === 0 ? "Any" : `${formatPrice(steps[lo])}${suffix}`}</span>
        <span>{hi === last ? "Any" : `${formatPrice(steps[hi])}${suffix}`}</span>
      </p>
      <div className={styles.rangeWrap}>
        <div className={styles.rangeTrack}>
          <div
            className={styles.rangeFill}
            style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }}
          />
        </div>
        {/* Minimum slider — only updates minPrice, leaves maxPrice untouched. */}
        <input
          type="range"
          min={0}
          max={last}
          step={1}
          value={lo}
          aria-label="Minimum price"
          className={styles.rangeInput}
          style={{ zIndex: lo >= last - 1 ? 3 : 1 }}
          onChange={(e) => {
            const nextLo = Math.min(Number(e.target.value), hi);
            onChange(nextLo === 0 ? null : steps[nextLo], maxPrice);
          }}
        />
        {/* Maximum slider — only updates maxPrice, leaves minPrice untouched. */}
        <input
          type="range"
          min={0}
          max={last}
          step={1}
          value={hi}
          aria-label="Maximum price"
          className={styles.rangeInput}
          style={{ zIndex: 2 }}
          onChange={(e) => {
            const nextHi = Math.max(Number(e.target.value), lo);
            onChange(minPrice, nextHi === last ? null : steps[nextHi]);
          }}
        />
      </div>
    </div>
  );
}

type FilterPanelProps = {
  open: boolean;
  draft: PropertyFilters;
  onChange: (patch: Partial<PropertyFilters>) => void;
  onReset: () => void;
  onClose: () => void;
  facets: PropertyFacets;
};

export default function FilterPanel({
  open,
  draft,
  onChange,
  onReset,
  onClose,
  facets,
}: FilterPanelProps) {
  const listingCounts: Record<ListingType, number> = {
    "": facets.total,
    for_sale: facets.forSale,
    for_rent: facets.forRent,
  };
  const kindCounts: Record<PropertyKind, number> = {
    "": facets.total,
    Residential: facets.house,
    Condo: facets.condo,
    Commercial: facets.commercial,
    Land: facets.land,
  };
  const listingOptions = LISTING_OPTIONS.map((option) => ({
    ...option,
    count: listingCounts[option.value],
  }));
  const kindOptions = KIND_OPTIONS.map((option) => ({
    ...option,
    count: kindCounts[option.value],
  }));

  return (
    <>
      <div
        className={`${styles.overlay} ${open ? styles.overlayOpen : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        id="property-filters"
        aria-label="Filters"
        className={`${styles.panel} ${open ? styles.panelOpen : ""}`}
      >
        <div className={styles.panelHeader}>
          <h2>Filters</h2>
          <button
            type="button"
            className={styles.resetButton}
            onClick={onReset}
            aria-label="Reset all filters"
            title="Reset filters"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
        </div>

        <div className={styles.panelBody}>
          <div className={styles.field}>
            <label htmlFor="filter-search" className={styles.label}>
              Search
            </label>
            <input
              id="filter-search"
              type="search"
              className={styles.input}
              value={draft.q}
              maxLength={100}
              placeholder="Address, MLS®, city or postal code"
              onChange={(e) => onChange({ q: e.target.value })}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="filter-city" className={styles.label}>
              City or postal code
            </label>
            <input
              id="filter-city"
              className={styles.input}
              value={draft.city}
              maxLength={100}
              placeholder="e.g. St. John’s or A1A"
              onChange={(e) => onChange({ city: e.target.value })}
            />
          </div>

          <Field label="Listing type">
            <Segmented
              label="Listing type"
              options={listingOptions}
              value={draft.listingType}
              onChange={(value) =>
                onChange({
                  listingType: value,
                  minPrice: null,
                  maxPrice: null,
                })
              }
            />
          </Field>

          <Field label="Price">
            {draft.listingType ? (
              <PriceRange
                listingType={draft.listingType}
                minPrice={draft.minPrice}
                maxPrice={draft.maxPrice}
                onChange={(minPrice, maxPrice) =>
                  onChange({ minPrice, maxPrice })
                }
              />
            ) : (
              <p className={styles.hint}>
                Choose For sale or For rent to set a price range.
              </p>
            )}
          </Field>

          <Field label="Bedrooms">
            <Segmented
              label="Bedrooms"
              options={BED_OPTIONS}
              value={draft.beds}
              onChange={(beds) => onChange({ beds })}
            />
          </Field>

          <Field label="Bathrooms">
            <Segmented
              label="Bathrooms"
              options={BATH_OPTIONS}
              value={draft.baths}
              onChange={(baths) => onChange({ baths })}
            />
          </Field>

          <Field label="Property type">
            <Segmented
              label="Property type"
              options={kindOptions}
              value={draft.type}
              onChange={(type) => onChange({ type })}
            />
          </Field>

          <Field label="Square footage">
            <div className={styles.rangeInputs}>
              <input
                type="number"
                className={styles.input}
                placeholder="Min"
                min={0}
                value={draft.minSqft ?? ""}
                onChange={(e) =>
                  onChange({
                    minSqft: e.target.value ? Number(e.target.value) : null,
                  })
                }
              />
              <span>–</span>
              <input
                type="number"
                className={styles.input}
                placeholder="Max"
                min={0}
                value={draft.maxSqft ?? ""}
                onChange={(e) =>
                  onChange({
                    maxSqft: e.target.value ? Number(e.target.value) : null,
                  })
                }
              />
            </div>
          </Field>

          <Field label="Features">
            <div className={styles.checkboxGrid}>
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={draft.waterfront}
                  onChange={(e) => onChange({ waterfront: e.target.checked })}
                />
                Waterfront
              </label>
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={draft.hasBasement}
                  onChange={(e) => onChange({ hasBasement: e.target.checked })}
                />
                Basement
              </label>
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={draft.hasPool}
                  onChange={(e) => onChange({ hasPool: e.target.checked })}
                />
                Pool
              </label>
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={draft.hasFireplace}
                  onChange={(e) => onChange({ hasFireplace: e.target.checked })}
                />
                Fireplace
              </label>
            </div>
          </Field>

          <Field label="Sort by">
            <Segmented
              label="Sort by"
              options={SORT_OPTIONS}
              value={draft.sort}
              onChange={(sort) => onChange({ sort })}
            />
          </Field>
        </div>
      </aside>
    </>
  );
}
