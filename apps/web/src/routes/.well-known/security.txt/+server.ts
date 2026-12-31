import { mulverse } from "@mulverse/content/company";
import { siteConfig } from "#lib/app/config/site.js";
import type { RequestHandler } from "./$types";

export const prerender = true;

export const GET: RequestHandler = () => {
  const content = [
    `Contact: mailto:${mulverse.contact.generalEmail}`,
    `Canonical: ${siteConfig.url}/.well-known/security.txt`,
    `Policy: ${siteConfig.url}/c/security`,
    "Preferred-Languages: en, ar",
    "Expires: 2027-12-31T23:59:59.000Z",
    "",
  ].join("\n");

  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
};
