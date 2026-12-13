import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { purgeCloudflarePaths } from "./cloudflare-cache";

describe("purgeCloudflarePaths", () => {
  beforeEach(() => {
    vi.stubEnv("CLOUDFLARE_API_TOKEN", "");
    vi.stubEnv("CLOUDFLARE_ZONE_ID", "");
    vi.stubEnv("CLOUDFLARE_CACHE_HOST", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("does nothing when Cloudflare purge is not configured", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(purgeCloudflarePaths(["/"])).resolves.toEqual({
      configured: false,
      purged: 0,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("purges unique paths from the configured canonical host", async () => {
    vi.stubEnv("CLOUDFLARE_API_TOKEN", "test-token");
    vi.stubEnv("CLOUDFLARE_ZONE_ID", "test-zone");
    vi.stubEnv("CLOUDFLARE_CACHE_HOST", "www.tanvirrifatnl.ca");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(purgeCloudflarePaths(["/", "/", "/blogs/post?ref=home"])).resolves.toEqual({
      configured: true,
      purged: 2,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.cloudflare.com/client/v4/zones/test-zone/purge_cache",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer test-token",
        }),
        body: JSON.stringify({
          files: [
            "https://www.tanvirrifatnl.ca/",
            "https://www.tanvirrifatnl.ca/blogs/post?ref=home",
          ],
        }),
      }),
    );
  });

  it("fails explicitly when Cloudflare rejects a purge", async () => {
    vi.stubEnv("CLOUDFLARE_API_TOKEN", "test-token");
    vi.stubEnv("CLOUDFLARE_ZONE_ID", "test-zone");
    vi.stubEnv("CLOUDFLARE_CACHE_HOST", "www.tanvirrifatnl.ca");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({
          errors: [{ message: "Invalid zone" }],
          success: false,
        }), { status: 403 }),
      ),
    );

    await expect(purgeCloudflarePaths(["/"])).rejects.toThrow(
      "Cloudflare cache purge failed (403): Invalid zone",
    );
  });

  it("rejects paths that could target another host", async () => {
    vi.stubEnv("CLOUDFLARE_API_TOKEN", "test-token");
    vi.stubEnv("CLOUDFLARE_ZONE_ID", "test-zone");
    vi.stubEnv("CLOUDFLARE_CACHE_HOST", "www.tanvirrifatnl.ca");

    await expect(purgeCloudflarePaths(["//outside.example"])).rejects.toThrow(
      "Invalid Cloudflare cache purge path",
    );
  });
});
