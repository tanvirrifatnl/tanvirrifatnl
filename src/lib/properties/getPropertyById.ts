import { cache } from "react";
import { getDDFProperty } from "@/lib/ddf";
import { cachedGetListing } from "@/lib/properties/db";

const MAX_ID_LENGTH = 64;

/**
 * Fetches one active listing by its DDF ListingKey (the id used in /properties/[id]).
 * Returns null when the listing doesn't exist or isn't public, so the page can call notFound().
 * React's cache() dedupes the call within one request, so generateMetadata and the page can both call it.
 */
export const getPropertyById = cache(async (id: string) => {
  const key = id.trim();
  if (!key || key.length > MAX_ID_LENGTH || /\s/.test(key)) return null;

  // Hybrid: DB for NL (cached), live DDF for everything else (fallback).
  if (process.env.LISTINGS_SOURCE === "db") {
    try {
      const dbResult = await cachedGetListing(key);
      if (dbResult) return dbResult;
      // Not in DB (non-NL or missing) — fall through to live DDF.
    } catch (error) {
      console.error("getPropertyById (db) failed", key, error);
      // Fall through to live DDF on DB error.
    }
  }

  try {
    return await getDDFProperty(key);
  } catch (error) {
    // Covers both "not found / not public" and DDF outages. To tell them apart,
    // have getDDFProperty return null for the not-public case and rethrow other errors.
    console.error("getPropertyById failed", key, error);
    return null;
  }
});
