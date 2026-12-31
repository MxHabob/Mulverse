import { error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ params }) => {
  const configuredKey = process.env.INDEXNOW_KEY?.trim();
  if (!configuredKey || params.indexnowKey !== configuredKey) {
    error(404, "Not found");
  }

  return new Response(configuredKey, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
