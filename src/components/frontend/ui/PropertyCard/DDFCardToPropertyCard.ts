import type { DDFCard } from "@/lib/ddf"; // adjust to wherever your lib file lives

import type { PropertyCardData } from "./PropertyCard";

/**
 * Turns the DDFCard from `toDDFCard()` into the props PropertyCard expects.
 * Usage: <PropertyCard property={ddfCardToPropertyCard(card)} />
 */
export function ddfCardToPropertyCard(
  card: DDFCard,
  options: { isSaved?: boolean } = {},
): PropertyCardData {
  const hasStreet = Boolean(card.street);

  return {
    id: Number(card.listingKey) || 0,
    ddfListingKey: card.listingKey,
    slug: card.listingKey,
    title: card.title,

    // Street on the main line, "Toronto, ON" underneath.
    // When the listing hides its address, the locality becomes the main line.
    address: card.street || card.locality || card.title,
    locality: hasStreet ? card.locality || null : null,

    price: card.price ?? 0,
    priceOnRequest: card.price == null,
    listingType: card.listingType,
    priceSuffix: card.priceSuffix,
    isFeatured: false,
    status: "active",

    bedrooms: card.bedrooms,
    bathrooms: card.bathrooms,
    squareFeet: card.squareFeet,
    parkingSpaces: card.parkingSpaces,

    propertyType: card.structureType ?? card.propertyType,
    yearBuilt: card.yearBuilt,
    lotSize: card.lotSize,
    associationFee: card.associationFee,
    associationFeeFrequency: card.associationFeeFrequency,
    annualTax: card.annualTax,
    openHouse: card.openHouse,

    imageUrl: card.imageUrl,
    imageAlt: card.title,
    images: card.images,

    listingOffice: card.listingOffice,
    listingDate: card.listingDate,
    isSaved: options.isSaved,
  };
}
