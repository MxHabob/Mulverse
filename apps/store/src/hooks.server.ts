import { redirect } from "@sveltejs/kit";
import type { Handle } from "@sveltejs/kit/hooks";
import {
  cookieMaxAge,
  cookieName,
  getTextDirection,
} from "#lib/paraglide/runtime.js";
import { paraglideMiddleware } from "#lib/paraglide/server.js";
import { isCommercialProductionEnvironment } from "#lib/server/store-mode.js";
import { getStoreLocaleFromPath, getStorePath } from "#lib/i18n.js";

const handleParaglide: Handle = ({ event, resolve }) => {
  const legacyLocale = getStoreLocaleFromPath(event.url.pathname);
  if (legacyLocale) {
    event.cookies.set(cookieName, legacyLocale, {
      path: "/",
      maxAge: cookieMaxAge,
      sameSite: "lax",
      httpOnly: false,
      secure: event.url.protocol === "https:",
    });

    redirect(308, `${getStorePath(event.url.pathname)}${event.url.search}`);
  }

  const pathname = getStorePath(event.url.pathname);

  return paraglideMiddleware(event.request, async ({ locale }) => {
    const response = await resolve(event, {
      transformPageChunk: ({ html }) =>
        html
          .replace("%paraglide.lang%", locale)
          .replace("%paraglide.dir%", getTextDirection(locale)),
    });

    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    response.headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), payment=()",
    );

    if (
      !isCommercialProductionEnvironment() ||
      pathname.startsWith("/checkout") ||
      pathname.startsWith("/order")
    ) {
      response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    }

    const cacheControl = (event.locals as { cacheControl?: string })
      .cacheControl;
    if (cacheControl && !response.headers.has("cache-control")) {
      response.headers.set("cache-control", cacheControl);
    }

    return response;
  });
};

export const handle: Handle = handleParaglide;
