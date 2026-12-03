import type { Handle } from "@sveltejs/kit/hooks";
import { getTextDirection } from "#lib/paraglide/runtime.js";
import { paraglideMiddleware } from "#lib/paraglide/server.js";
import { isCommercialProductionEnvironment } from "#lib/server/store-mode.js";

const handleParaglide: Handle = ({ event, resolve }) =>
  paraglideMiddleware(event.request, async ({ request, locale }) => {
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
    response.headers.set(
      "Referrer-Policy",
      "strict-origin-when-cross-origin",
    );
    response.headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), payment=()",
    );

    if (
      !isCommercialProductionEnvironment() ||
      event.url.pathname.startsWith("/checkout")
    ) {
      response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    }

    return response;
  });

export const handle: Handle = handleParaglide;
