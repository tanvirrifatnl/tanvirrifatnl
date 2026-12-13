import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getDDFProperties: vi.fn(),
  getLatestProperties: vi.fn(),
}));

vi.mock("@/lib/ddf", () => ({
  getDDFProperties: mocks.getDDFProperties,
}));

vi.mock("@/lib/properties/getLatestProperties", () => ({
  getLatestProperties: mocks.getLatestProperties,
}));

describe("GET /api/cron/warm-ddf", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", "test-cron-secret");
    vi.stubEnv("LISTINGS_SOURCE", "db");
    mocks.getDDFProperties.mockReset();
    mocks.getLatestProperties.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("skips warming when listings are served from the database", async () => {
    const { GET } = await import("./route");
    const request = new NextRequest("http://localhost:3000/api/cron/warm-ddf", {
      headers: { authorization: "Bearer test-cron-secret" },
    });

    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      success: true,
      skipped: true,
    });
    expect(mocks.getDDFProperties).not.toHaveBeenCalled();
    expect(mocks.getLatestProperties).not.toHaveBeenCalled();
  });
});
