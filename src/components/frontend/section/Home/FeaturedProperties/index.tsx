"use client";

import { useMemo, useState } from "react";
import Button from "@/components/frontend/ui/Button";
import Title from "@/components/frontend/ui/Title";
import PropertyCard from "@/components/frontend/ui/PropertyCard/PropertyCard";
import type { PropertyCardData } from "@/components/frontend/ui/PropertyCard/PropertyCard";
import { ArrowTopRightIcon } from "@/icons";
import styles from "./index.module.css";
import Container from "@/components/frontend/layout/Container";

type FilterType = "all" | "for_sale" | "for_rent";

type LatestPropertiesProps = {
  properties: PropertyCardData[];
  limit?: number;
};

// FIX: Robust Date Parser that handles "Today", "Yesterday", "Nov 15, 2024", or ISO strings
function getPropertyTimestamp(property: PropertyCardData): number {
  const raw = property.listingDate;
  if (!raw) return 0;

  const trimmed = String(raw).trim();
  if (trimmed === "Today") return Date.now();
  if (trimmed === "Yesterday") return Date.now() - 24 * 60 * 60 * 1000;

  // Try standard parse
  const time = Date.parse(trimmed);
  if (!Number.isNaN(time)) return time;

  // Fallback for "MMM DD, YYYY" formatted strings if Date.parse fails locally
  const parts = trimmed.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (parts) {
    const [, month, day, year] = parts;
    const parsed = Date.parse(`${month} ${day}, ${year}`);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  return 0;
}

export default function LatestProperties({
  properties = [],
  limit = 6,
}: LatestPropertiesProps) {
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");

  const latestProperties = useMemo(() => {
    if (!Array.isArray(properties) || properties.length === 0) return [];

    // Filter out Land or Commercial
    const validProperties = properties.filter((p) => {
      const typeStr = String(p.propertyType || "").toLowerCase();
      if (!typeStr) return true;
      return !typeStr.includes("land") && !typeStr.includes("commercial");
    });

    // Match tab selection
    const base = validProperties.filter((p) => {
      if (activeFilter === "all") return true;
      const lType = String(p.listingType || "").toLowerCase();
      return lType === activeFilter;
    });

    // Sort newest first by parsed timestamp
    return [...base]
      .sort((a, b) => getPropertyTimestamp(b) - getPropertyTimestamp(a))
      .slice(0, limit);
  }, [activeFilter, properties, limit]);

  return (
    <section className={styles.section}>
      <Container>
        <div className={styles.container}>
          <Title
            title="Latest Properties"
            subtitle="Fresh on the market — the newest listings added to our portfolio."
            eyebrow="Properties"
          />

          {properties.length === 0 ? (
            <p className={styles.emptyMessage}>No properties available yet!</p>
          ) : (
            <>
              <div className={styles.tabs}>
                <button
                  className={`${styles.tab} ${activeFilter === "all" ? styles.active : ""}`}
                  onClick={() => setActiveFilter("all")}
                  type="button"
                >
                  All Properties
                </button>
                <button
                  className={`${styles.tab} ${activeFilter === "for_sale" ? styles.active : ""}`}
                  onClick={() => setActiveFilter("for_sale")}
                  type="button"
                >
                  For Sale
                </button>
                <button
                  className={`${styles.tab} ${activeFilter === "for_rent" ? styles.active : ""}`}
                  onClick={() => setActiveFilter("for_rent")}
                  type="button"
                >
                  For Rent
                </button>
              </div>

              {latestProperties.length === 0 ? (
                <p className={styles.emptyMessage}>
                  No {activeFilter === "for_sale" ? "for sale" : "for rent"}{" "}
                  listings yet.
                </p>
              ) : (
                <div className={styles.grid}>
                  {latestProperties.map((property) => (
                    <PropertyCard
                      key={property.ddfListingKey ?? property.id}
                      property={property}
                    />
                  ))}
                </div>
              )}

              <div className={styles.footer}>
                <Button
                  href="/properties"
                  size="md"
                  variant="secondary"
                  rightIcon={<ArrowTopRightIcon size={20} />}
                >
                  See All Listings
                </Button>
              </div>
            </>
          )}
        </div>
      </Container>
    </section>
  );
}
