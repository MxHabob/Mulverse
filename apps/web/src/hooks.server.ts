import type { Handle } from "@sveltejs/kit/hooks";
import { getTextDirection } from "#lib/paraglide/runtime.js";
import { paraglideMiddleware } from "#lib/paraglide/server.js";

const MACHINE_ROUTE_PREFIXES = [
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
  "/llms-full.txt",
  "/m/rss.xml",
  "/r/rss.xml",
  "/.well-known/",
  "/api/",
];

function isMachineRoute(pathname: string): boolean {
  return (
    MACHINE_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    /^\/[a-zA-Z0-9-]{8,64}\.txt$/.test(pathname)
  );
}

const handleParaglide: Handle = ({ event, resolve }) => {
  if (isMachineRoute(event.url.pathname)) {
    return resolve(event);
  }

  return paraglideMiddleware(event.request, ({ request, locale }) => {
    return resolve(
      { ...event, request },
      {
        transformPageChunk: ({ html }) =>
          html
            .replace("%paraglide.lang%", locale)
            .replace("%paraglide.dir%", getTextDirection(locale)),
      },
    );
  });
};

export const handle: Handle = handleParaglide;
