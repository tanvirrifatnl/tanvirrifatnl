// src/app/api/map-tiles/[...slug]/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string[] }> }
) {
  // Await params for Next.js 15 compatibility
  const { slug } = await params;

  // Reconstruct the path: e.g., ["13", "1234", "5678.png"] -> "13/1234/5678.png"
  const path = slug.join("/");

  const apiKey = process.env.CARTO_MAP_API_KEY;

  if (!apiKey) {
    return new NextResponse("Map API key not configured", { status: 500 });
  }

  const targetUrl = `https://basemaps.cartocdn.com/rastertiles/voyager/${path}?key=${apiKey}`;

  try {
    const response = await fetch(targetUrl);

    if (!response.ok) {
      return new NextResponse("Failed to fetch map tile", { status: response.status });
    }

    const buffer = await response.arrayBuffer();

    // Cache the tile at the edge to save your API quota and improve load times
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch (error) {
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
