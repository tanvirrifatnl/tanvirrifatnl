import type { Metadata } from "next";
import { getPayload } from "payload";
import config from "@payload-config";
import WhyWorkWithUs from "@/components/frontend/section/Home/WhyWorkWithUs";
import FeaturedProperties from "@/components/frontend/section/Home/FeaturedProperties";
import SoldProperties from "@/components/frontend/section/Home/SoldProperties";
import LocalAreas from "@/components/frontend/section/Home/LocalAreas";
import Banner from "@/components/frontend/ui/Banner";
import HeroSection from "@/components/frontend/section/Home/HeroSection";
import FromTheBlog from "@/components/frontend/section/Home/FromTheBlog";
import Testimonials, {
  type TestimonialItem,
} from "@/components/frontend/section/Home/Testimonials";
import type { PropertyCardData } from "@/components/frontend/ui/PropertyCard/PropertyCard";
import { blogCardSelect, toBlogCardData } from "@/lib/blog-card-data";
import {
  propertyCardSelect,
  toPropertyCardData,
} from "@/lib/property-card-data";
import { getLatestProperties } from "@/lib/properties/getLatestProperties";
import "./styles.css";

export const metadata: Metadata = {
  description:
    "Browse homes, condos, and properties for sale in St. John's, Newfoundland. Expert real estate services with halal financing options available.",
};

export const dynamic = "force-dynamic";

function dedupeProperties(properties: PropertyCardData[]): PropertyCardData[] {
  const seen = new Map<string, PropertyCardData>();
  for (const property of properties) {
    const key = String(property.ddfListingKey ?? property.id ?? "");
    if (!key || seen.has(key)) continue;
    seen.set(key, property);
  }
  return Array.from(seen.values());
}

export default async function HomePage() {
  const payload = await getPayload({ config });

  const [
    latestAll,
    latestForSale,
    latestForRent,
    { docs: rawTestimonials, totalDocs: totalTestimonials },
    { docs: rawBlogPosts },
    { docs: rawSoldProperties },
  ] = await Promise.all([
    // Three independent, individually cached buckets so the "For Rent" tab
    // always has real data even if the newest 12 listings happen to be sales.
    getLatestProperties(12),
    getLatestProperties(12, "for_sale"),
    getLatestProperties(12, "for_rent"),
    payload.find({
      collection: "testimonials",
      depth: 1,
      limit: 8,
      overrideAccess: false,
      sort: "-isFeatured",
    }),
    payload.find({
      collection: "blog-posts",
      depth: 1,
      limit: 3,
      overrideAccess: false,
      select: blogCardSelect,
      sort: ["-isFeatured", "-publishedAt"],
      where: {
        status: { equals: "published" },
      },
    }),
    payload.find({
      collection: "properties",
      depth: 1,
      limit: 6,
      select: propertyCardSelect,
      sort: "-updatedAt",
      where: {
        listingStatus: { equals: "sold" },
      },
    }),
  ]);

  const soldProperties = rawSoldProperties.map(toPropertyCardData);

  const testimonials: TestimonialItem[] = rawTestimonials.map((testimonial) => {
    const property = testimonial.property;

    return {
      id: testimonial.id,
      clientName: testimonial.clientName,
      propertyTitle:
        property && typeof property !== "number" ? property.title : null,
      rating: testimonial.rating ?? null,
      reviewText: testimonial.reviewText,
    };
  });

  const blogPosts = rawBlogPosts.map(toBlogCardData);

  // Rent first so that if a listing appears in multiple buckets the rental
  // version wins; the client re-sorts by date anyway.
  const featuredProperties = dedupeProperties([
    ...latestForRent,
    ...latestForSale,
    ...latestAll,
  ]);

  return (
    <main>
      <HeroSection />
      {/* <WhyWorkWithUs /> */}
      <FeaturedProperties properties={featuredProperties} />
      <SoldProperties properties={soldProperties} />
      <LocalAreas />
      <Testimonials
        testimonials={testimonials}
        totalCount={totalTestimonials}
      />
      <Banner
        variant="overlay"
        eyebrow="Mortgage Calculator"
        title="Know your numbers before you start looking"
        description="Estimate your monthly mortgage payment in minutes — no sign-up needed."
        bgImage="/images/cta_image.webp"
        primaryCtaLabel="Calculate Now"
        primaryCtaHref="/mortgage-calculator"
        ctaButtonArrow={false}
      />
      <FromTheBlog posts={blogPosts} />
    </main>
  );
}
