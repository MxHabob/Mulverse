import { json } from "@sveltejs/kit";
import { siteConfig } from "#lib/app/config/site.js";
import { toAbsoluteUrl } from "#lib/seo/schema.js";
import type { RequestHandler } from "./$types";

const NOINDEX_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow",
  "Cache-Control": "no-store",
};

function isAuthorized(request: Request): boolean {
  const secret = process.env.SEO_NOTIFY_SECRET?.trim();
  if (!secret) return false;
  const authHeader = request.headers.get("authorization");
  if (authHeader === `Bearer ${secret}`) return true;
  return request.headers.get("x-seo-notify-secret") === secret;
}

export const POST: RequestHandler = async ({ request }) => {
  if (!isAuthorized(request)) {
    return json(
      { ok: false, error: "Unauthorized" },
      { status: 401, headers: NOINDEX_HEADERS },
    );
  }

  const indexNowKey = process.env.INDEXNOW_KEY?.trim();
  if (!indexNowKey) {
    return json(
      { ok: false, error: "INDEXNOW_KEY is not configured" },
      { status: 503, headers: NOINDEX_HEADERS },
    );
  }

  let body: { urls?: string[] } = {};
  try {
    body = (await request.json()) as { urls?: string[] };
  } catch {
    return json(
      { ok: false, error: "Invalid JSON payload" },
      { status: 400, headers: NOINDEX_HEADERS },
    );
  }

  const rawUrls = Array.isArray(body.urls) ? body.urls : ["/"];
  const urlList = rawUrls
    .filter((u): u is string => typeof u === "string" && u.trim().length > 0)
    .map((u) => toAbsoluteUrl(u.trim()))
    .filter((u) => u.startsWith(siteConfig.url))
    .slice(0, 100);

  if (urlList.length === 0) {
    return json(
      { ok: false, error: "No valid site URLs provided" },
      { status: 400, headers: NOINDEX_HEADERS },
    );
  }

  const host = new URL(siteConfig.url).host;
  const keyLocation = `${siteConfig.url}/${indexNowKey}.txt`;

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key: indexNowKey,
        keyLocation,
        urlList,
      }),
      signal: AbortSignal.timeout(8000),
    });

    return json(
      {
        ok: res.ok,
        status: res.status,
        submitted: urlList.length,
        urlList,
      },
      { status: res.ok ? 200 : 502, headers: NOINDEX_HEADERS },
    );
  } catch (err) {
    return json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "IndexNow request failed",
      },
      { status: 502, headers: NOINDEX_HEADERS },
    );
  }
};
