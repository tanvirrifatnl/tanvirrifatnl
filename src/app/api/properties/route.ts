import { NextResponse } from "next/server";
import { fetchPropertyPage } from "@/lib/properties/fetchPropertyPage";
import { filtersFromRecord } from "@/lib/properties/query";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const record = Object.fromEntries(url.searchParams.entries());
    const filters = filtersFromRecord(record);
    const page = Math.max(
      1,
      Math.min(1000, Math.floor(Number(record.page)) || 1),
    );

    const data = await fetchPropertyPage(filters, page);
    return NextResponse.json({
      properties: Array.isArray(data.properties) ? data.properties : [],
      hasNextPage: Boolean(data.hasNextPage),
    });
  } catch (error) {
    console.error("[api/properties] failed", error);
    return NextResponse.json(
      {
        error: "Listings are temporarily unavailable.",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 502 },
    );
  }
}
