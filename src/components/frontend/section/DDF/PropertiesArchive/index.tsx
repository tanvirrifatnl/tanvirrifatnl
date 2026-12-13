"use client";

import Link from "next/link";
import PropertyCard, {
  type PropertyCardData,
} from "@/components/frontend/ui/PropertyCard/PropertyCard";
import Container from "@/components/frontend/layout/Container";
import Button from "@/components/frontend/ui/Button";
import type { DDFCard } from "@/lib/ddf";
import styles from "./index.module.css";

type Props = {
  properties: DDFCard[];
  hasNextPage: boolean;
  params: Record<string, string>;
};

function asCard(property: DDFCard): PropertyCardData {
  return {
    id: 0,
    ddfListingKey: property.listingKey,
    slug: property.listingKey,
    title: property.title,
    address: property.address,
    price: property.price ?? 0,
    priceOnRequest: property.price === null,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    squareFeet: property.squareFeet,
    imageUrl: property.imageUrl,
    imageAlt: property.title,
    listingType: property.listingType,
    priceSuffix: property.priceSuffix,
    listingOffice: property.listingOffice,
    listingDate: property.listingDate,
    isFeatured: false,
  };
}

export default function PropertiesArchive({
  properties,
  hasNextPage,
  params,
}: Props) {
  const page = Number(params.page || "1") || 1;
  const queryFor = (nextPage: number) => {
    const next = new URLSearchParams(params);
    next.set("page", String(nextPage));
    return `/properties?${next.toString()}`;
  };
  return (
    <section className={styles.section}>
      <Container>
        <div className={styles.wrapper}>
          <p>Properties</p>
          <h1>Find your next home</h1>
          <form className={styles.filters} action="/properties">
            <label>
              <span>City or postal code</span>
              <input
                name="city"
                defaultValue={params.city}
                placeholder="e.g. St. John’s"
              />
            </label>
            <label>
              <span>Listing type</span>
              <select name="listingType" defaultValue={params.listingType}>
                <option value="">For sale or rent</option>
                <option value="for_sale">For sale</option>
                <option value="for_rent">For rent</option>
              </select>
            </label>
            <label>
              <span>Min price</span>
              <input
                name="minPrice"
                type="number"
                min="0"
                defaultValue={params.minPrice}
                placeholder="No minimum"
              />
            </label>
            <label>
              <span>Max price</span>
              <input
                name="maxPrice"
                type="number"
                min="0"
                defaultValue={params.maxPrice}
                placeholder="No maximum"
              />
            </label>
            <label>
              <span>Bedrooms</span>
              <select name="beds" defaultValue={params.beds}>
                <option value="">Any</option>
                <option value="1">1+</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
                <option value="5">5+</option>
              </select>
            </label>
            <label>
              <span>Bathrooms</span>
              <select name="baths" defaultValue={params.baths}>
                <option value="">Any</option>
                <option value="1">1+</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
              </select>
            </label>
            <label>
              <span>Property type</span>
              <select name="type" defaultValue={params.type}>
                <option value="">Any type</option>
                <option value="Residential">Residential</option>
                <option value="Condo">Condo</option>
                <option value="Commercial">Commercial</option>
                <option value="Land">Land</option>
              </select>
            </label>
            <div className={styles.actions}>
              <Button type="submit" size="sm">
                Search
              </Button>
              <Button href="/properties" size="sm" variant="secondary">
                Clear
              </Button>
            </div>
          </form>
          {properties.length ? (
            <div className={styles.grid}>
              {properties.map((property) => (
                <PropertyCard
                  key={property.listingKey}
                  property={asCard(property)}
                  href={`/properties/${encodeURIComponent(property.listingKey)}`}
                />
              ))}
            </div>
          ) : (
            <p>No matching properties were found.</p>
          )}
          <div style={{ display: "flex", gap: 12, marginTop: 32 }}>
            {page > 1 && <Link href={queryFor(page - 1)}>Previous</Link>}
            {hasNextPage && <Link href={queryFor(page + 1)}>Next</Link>}
          </div>
        </div>
      </Container>
    </section>
  );
}
