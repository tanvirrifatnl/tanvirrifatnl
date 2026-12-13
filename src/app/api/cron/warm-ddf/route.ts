import type { NextRequest } from "next/server";
import { getDDFProperties } from "@/lib/ddf";
import { getLatestProperties } from "@/lib/properties/getLatestProperties";
import { buildDDFQuery, DEFAULT_FILTERS } from "@/lib/properties/query";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Pages to keep hot. Page 1 renders SSR, pages 2–3 come from "Load more". */
const PAGES = [1, 2, 3];

/**
 * Keeps the default listing pages and homepage featured listings in Next's
 * data cache. Schedule on cron-job.com every 4–5 minutes with
 * `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET) {
    console.error("[cron/warm-ddf] CRON_SECRET is not configured");
    return Response.json({ error: "Cron is not configured" }, { status: 503 });
  }

  if (
    request.headers.get("authorization") !==
    `Bearer ${process.env.CRON_SECRET}`
  ) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (process.env.LISTINGS_SOURCE === "db") {
    return Response.json({
      success: true,
      skipped: true,
      reason: "Listings are served from the database cache.",
    });
  }

  const startedAt = Date.now();
  try {
    const pages: number[] = [];
    for (const page of PAGES) {
      const result = await getDDFProperties(buildDDFQuery(DEFAULT_FILTERS, page));
      if (result.properties.length === 0) break;
      pages.push(page);
    }

    const featured = await getLatestProperties(12);

    return Response.json({
      success: true,
      pages,
      featured: featured.length,
      durationMs: Date.now() - startedAt,
    });
  } catch (error) {
    console.error("[cron/warm-ddf] failed", error);
    return Response.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Warm failed",
      },
      { status: 500 },
    );
  }
}
