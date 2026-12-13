import type { Metadata } from "next";

import ContactPanel from "@/components/frontend/section/Contact/ContactPanel";
import { getPersonalInfo } from "@/lib/fetch-personal-info";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact Tanvir Rifat Realtor for buying, selling, financing, and listing questions.",
};

type Props = {
  searchParams: Promise<{
    type?: string;
    propertyId?: string;
    title?: string;
    listingKey?: string;
  }>;
};

export default async function ContactPage({ searchParams }: Props) {
  const params = await searchParams;
  const propertyId = params.propertyId ? Number(params.propertyId) : undefined;
  const personalInfo = await getPersonalInfo();

  return (
    <ContactPanel
      personalInfo={personalInfo}
      contactType={params.type}
      propertyId={Number.isNaN(propertyId) ? undefined : propertyId}
      propertyTitle={params.title}
      ddfListingKey={params.listingKey}
    />
  );
}
