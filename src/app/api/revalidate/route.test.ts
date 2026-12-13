import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  purgeCloudflarePaths: vi.fn(),
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
  revalidateTag: mocks.revalidateTag,
}));

vi.mock("@/lib/cloudflare-cache", () => ({
  purgeCloudflarePaths: mocks.purgeCloudflarePaths,
}));

function request(body: unknown, secret = "test-secret") {
  return new NextRequest(
    `http://localhost:3000/api/revalidate?secret=${secret}`,
    {
      body: JSON.stringify(body),
      headers: { "content-type": "application/json" },
      method: "POST",
    },
  );
}

describe("POST /api/revalidate", () => {
  beforeEach(() => {
    vi.stubEnv("REVALIDATION_SECRET", "test-secret");
    mocks.purgeCloudflarePaths.mockReset();
    mocks.revalidatePath.mockReset();
    mocks.revalidateTag.mockReset();
    mocks.purgeCloudflarePaths.mockResolvedValue({
      configured: true,
      purged: 3,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("purges changed paths and listing pages from Cloudflare", async () => {
    const { POST } = await import("./route");

    const response = await POST(
      request({ paths: ["/about"], tags: ["listings"] }),
    );

    expect(response.status).toBe(200);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/about", "page");
    expect(mocks.revalidateTag).toHaveBeenCalledWith("listings", {
      expire: 0,
    });
    expect(mocks.purgeCloudflarePaths).toHaveBeenCalledWith([
      "/about",
      "/",
      "/properties",
    ]);
  });

  it("reports Cloudflare purge failures after revalidating Next.js", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.purgeCloudflarePaths.mockRejectedValue(new Error("purge denied"));
    const { POST } = await import("./route");

    const response = await POST(request({ paths: ["/about"] }));

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      message: "Next.js cache was revalidated, but Cloudflare purge failed.",
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/about", "page");
    vi.restoreAllMocks();
  });
});
