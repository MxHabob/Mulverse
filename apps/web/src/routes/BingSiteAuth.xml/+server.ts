import type { RequestHandler } from "./$types";

export const prerender = true;

const BING_SITE_AUTH_XML = `<?xml version="1.0"?>
<users>
\t<user>F932195226923CDBE780791D3B551EB1</user>
</users>
`;

export const GET: RequestHandler = () =>
  new Response(BING_SITE_AUTH_XML, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
