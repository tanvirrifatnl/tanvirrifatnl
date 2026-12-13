import "server-only";

type CloudflarePurgeResponse = {
  errors?: { message?: string }[];
  success: boolean;
};

const PURGE_BATCH_SIZE = 100;

export async function purgeCloudflarePaths(paths: string[]) {
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
  const zoneId = process.env.CLOUDFLARE_ZONE_ID?.trim();
  const cacheHost = process.env.CLOUDFLARE_CACHE_HOST?.trim();

  if (!apiToken && !zoneId && !cacheHost) {
    return { configured: false, purged: 0 };
  }

  if (!apiToken || !zoneId || !cacheHost) {
    throw new Error(
      "CLOUDFLARE_API_TOKEN, CLOUDFLARE_ZONE_ID, and CLOUDFLARE_CACHE_HOST must all be configured.",
    );
  }

  if (!/^[a-z0-9.-]+$/i.test(cacheHost)) {
    throw new Error("CLOUDFLARE_CACHE_HOST must be a hostname without a scheme.");
  }

  const origin = `https://${cacheHost}`;
  const urls = [
    ...new Set(
      paths.map((path) => {
        if (!path.startsWith("/") || path.startsWith("//")) {
          throw new Error(`Invalid Cloudflare cache purge path: ${path}`);
        }

        const url = new URL(path, origin);
        if (url.origin !== origin) {
          throw new Error(`Invalid Cloudflare cache purge path: ${path}`);
        }

        return url.toString();
      }),
    ),
  ];

  for (let index = 0; index < urls.length; index += PURGE_BATCH_SIZE) {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${encodeURIComponent(zoneId)}/purge_cache`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          files: urls.slice(index, index + PURGE_BATCH_SIZE),
        }),
      },
    );
    const result = (await response.json()) as CloudflarePurgeResponse;

    if (!response.ok || !result.success) {
      const details = result.errors
        ?.map((error) => error.message)
        .filter(Boolean)
        .join("; ");
      throw new Error(
        `Cloudflare cache purge failed (${response.status})${details ? `: ${details}` : ""}`,
      );
    }
  }

  return { configured: true, purged: urls.length };
}
