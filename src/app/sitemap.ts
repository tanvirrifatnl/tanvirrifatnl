import { getPayload } from "payload";
import config from "@payload-config";
import type { MetadataRoute } from "next";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayload({ config });
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://tanvirrifatnl.ca";

  const staticPages = [
    "",
    "/about",
    "/blogs",
    "/contact",
    "/listing",
    "/sold-properties",
    "/mortgage-calculator",
  ];

  const staticEntries: MetadataRoute.Sitemap = staticPages.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  const { docs: properties } = await payload.find({
    collection: "properties",
    depth: 0,
    limit: 1000,
    select: { slug: true, updatedAt: true },
    where: { listingStatus: { in: ["active", "pending"] } },
  });

  const propertyEntries: MetadataRoute.Sitemap = properties.map((p) => ({
    url: `${siteUrl}/listing/${p.slug}`,
    lastModified: new Date(p.updatedAt),
    changeFrequency: "daily" as const,
    priority: 0.9,
  }));

  const { docs: blogs } = await payload.find({
    collection: "blog-posts",
    depth: 0,
    limit: 1000,
    select: { slug: true, updatedAt: true },
    where: { status: { equals: "published" } },
  });

  const blogEntries: MetadataRoute.Sitemap = blogs.map((p) => ({
    url: `${siteUrl}/blogs/${p.slug}`,
    lastModified: new Date(p.updatedAt),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [...staticEntries, ...propertyEntries, ...blogEntries];
}
