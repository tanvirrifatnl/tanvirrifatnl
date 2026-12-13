// src/app/(frontend)/properties/[propertyID]/page.tsx

import { notFound } from "next/navigation";
import {
  cachedGetListing,
  cachedNearbyListings,
} from "@/lib/properties/db";
import { ddfDetailSections, ddfMedia } from "@/lib/ddf";
import { getPersonalInfo } from "@/lib/fetch-personal-info";
import DDFPropertyDetail from "@/components/frontend/section/DDF/PropertyDetail";

export default async function PropertyPage({
  params,
}: {
  // FIX: params is now a Promise in Next.js 15
  params: Promise<{ propertyID: string }>;
}) {
  // FIX: Await params to get the actual object
  const { propertyID } = await params;

  let currentListing;

  try {
    currentListing = await cachedGetListing(propertyID);
  } catch (e) {
    console.error(`[PropertyPage] Failed to fetch listing ${propertyID}:`, e);
    notFound();
  }

  // Safety check: Ensure the listing actually has a card
  if (!currentListing || !currentListing.card) {
    console.error(`[PropertyPage] Listing ${propertyID} returned no card data.`);
    notFound();
  }

  const property = currentListing.card;
  const raw = currentListing.raw;

  let relatedProperties: Awaited<ReturnType<typeof cachedNearbyListings>> = [];

  // Fetch Nearby Properties using Haversine formula (15km radius)
  if (property.latitude && property.longitude) {
    try {
      relatedProperties = await cachedNearbyListings(
        property.listingKey,
        property.latitude,
        property.longitude,
      );
    } catch (error) {
      console.error("Failed to fetch related properties", error);
    }
  }

  const personalInfo = await getPersonalInfo();
  const media = ddfMedia(raw);
  const details = ddfDetailSections(raw);

  const description =
    (typeof raw.PublicRemarks === "string" && raw.PublicRemarks) ||
    (typeof raw.PrivateRemarks === "string" && raw.PrivateRemarks) ||
    "";

  const buildingAreaUnits =
    typeof raw.BuildingAreaUnits === "string"
      ? raw.BuildingAreaUnits
      : typeof raw.LivingAreaUnits === "string"
        ? raw.LivingAreaUnits
        : null;

  const listingId = typeof raw.ListingId === "string" ? raw.ListingId : null;

  return (
    <DDFPropertyDetail
      property={property}
      media={media}
      description={description}
      details={details}
      buildingAreaUnits={buildingAreaUnits}
      listingId={listingId}
      mapUrl={null}
      realtorUrl={null}
      personalInfo={personalInfo}
      relatedProperties={relatedProperties}
    />
  );
}
