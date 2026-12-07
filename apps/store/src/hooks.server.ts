import { getText } from "@mulverse/catalog";
import { brandAssets } from "@mulverse/catalog/brands";
import type { Handle } from "@sveltejs/kit/hooks";
import { defaultStoreOrderConfig } from "#lib/config/order-config.js";
import {
  buildCanonicalUrl,
  STORE_OG_IMAGE_PATH,
} from "#lib/config/site-config.js";
import { m } from "#lib/paraglide/messages.js";
import { getTextDirection } from "#lib/paraglide/runtime.js";
import { paraglideMiddleware } from "#lib/paraglide/server.js";
import {
  getStoreSiteOrigin,
  isCommercialProductionEnvironment,
} from "#lib/server/store-mode.js";

const LINK_PREVIEW_BOT_UA =
  /whatsapp|facebookexternalhit|facebot|telegrambot|twitterbot|discordbot|slackbot|linkedinbot/i;

const brandNameBySlug = new Map<string, string>(
  brandAssets.map((brand) => [
    brand.slug.toLowerCase(),
    typeof brand.name === "string"
      ? brand.name
      : (brand.name.en ?? brand.name.ar ?? brand.slug),
  ]),
);

function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function extractPreviewSlug(url: URL): string | null {
  const fromQuery = (
    url.searchParams.get("app") ??
    url.searchParams.get("a") ??
    ""
  )
    .trim()
    .toLowerCase();
  if (fromQuery) return fromQuery;

  const rawToken = url.searchParams.get("k")?.replace(/\s+/g, "");
  if (!rawToken) return null;
  const dotIdx = rawToken.indexOf(".");
  if (dotIdx <= 0) return null;
  try {
    const decoded = Buffer.from(
      rawToken.slice(0, dotIdx),
      "base64url",
    ).toString("utf8");
    const slug = decoded.split("|")[0]?.trim().toLowerCase();
    return slug || null;
  } catch {
    return null;
  }
}

function resolvePreviewAppName(slug: string | null): string | null {
  if (!slug) return null;
  const known = brandNameBySlug.get(slug);
  if (known) return known;
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

function buildLinkPreviewResponse(url: URL, method: string): Response {
  const origin = getStoreSiteOrigin(url.origin);
  const ogImageUrl = buildCanonicalUrl(origin, STORE_OG_IMAGE_PATH);
  const ogUrl = `${buildCanonicalUrl(origin, url.pathname)}${url.search}`;
  const appSlug = extractPreviewSlug(url);
  const appName = resolvePreviewAppName(appSlug);
  const isOrderRoute = url.pathname.startsWith("/order");

  const siteName = getText(defaultStoreOrderConfig.whatsapp.businessName, "ar");
  const defaultTitle = m.store_title({}, { locale: "ar" });
  const defaultDescription = m.store_description({}, { locale: "ar" });

  const title = appName ? `${appName} — ${siteName}` : defaultTitle;
  const description = isOrderRoute
    ? appName
      ? `تفاصيل طلب ${appName} الموثّق من ${siteName} — ${defaultDescription}`
      : `تفاصيل طلب موثّق من ${siteName} — ${defaultDescription}`
    : appName
      ? `اطلب باقات ${appName} الموثّقة من ${siteName} — ${defaultDescription}`
      : defaultDescription;

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<title>${escapeHtmlAttr(title)}</title>
<meta name="description" content="${escapeHtmlAttr(description)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${escapeHtmlAttr(siteName)}" />
<meta property="og:url" content="${escapeHtmlAttr(ogUrl)}" />
<meta property="og:title" content="${escapeHtmlAttr(title)}" />
<meta property="og:description" content="${escapeHtmlAttr(description)}" />
<meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}" />
<meta property="og:image:secure_url" content="${escapeHtmlAttr(ogImageUrl)}" />
<meta property="og:image:type" content="image/png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${escapeHtmlAttr(title)}" />
<meta property="og:locale" content="ar_YE" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtmlAttr(title)}" />
<meta name="twitter:description" content="${escapeHtmlAttr(description)}" />
<meta name="twitter:image" content="${escapeHtmlAttr(ogImageUrl)}" />
</head>
<body></body>
</html>`;

  return new Response(method === "HEAD" ? null : html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300, s-maxage=3600",
      "x-content-type-options": "nosniff",
    },
  });
}

const handleParaglide: Handle = ({ event, resolve }) => {
  const userAgent = event.request.headers.get("user-agent") ?? "";
  const isPreviewPath =
    event.url.pathname === "/" ||
    event.url.pathname.startsWith("/catalog") ||
    event.url.pathname.startsWith("/checkout") ||
    event.url.pathname.startsWith("/order");

  if (
    isPreviewPath &&
    (event.request.method === "GET" || event.request.method === "HEAD") &&
    LINK_PREVIEW_BOT_UA.test(userAgent)
  ) {
    return buildLinkPreviewResponse(event.url, event.request.method);
  }

  return paraglideMiddleware(event.request, async ({ request, locale }) => {
    const response = await resolve(
      { ...event, request },
      {
        transformPageChunk: ({ html }) =>
          html
            .replace("%paraglide.lang%", locale)
            .replace("%paraglide.dir%", getTextDirection(locale)),
      },
    );

    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    response.headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), payment=()",
    );

    if (
      !isCommercialProductionEnvironment() ||
      event.url.pathname.startsWith("/checkout") ||
      event.url.pathname.startsWith("/order")
    ) {
      response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    }

    return response;
  });
};

export const handle: Handle = handleParaglide;
