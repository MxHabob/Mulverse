import { getServerEnv } from "#lib/server/server-env.js";
import { error, type RequestHandler } from "@sveltejs/kit";
import { readLocalReceiptFile } from "#lib/server/receipt-storage.js";

export const GET: RequestHandler = async ({ params, url }) => {
  const filename = params.file ?? "";
  const sig = url.searchParams.get("s") ?? "";
  const mergedEnv = getServerEnv();

  const found = await readLocalReceiptFile({
    filename,
    signature: sig,
    env: mergedEnv,
  });
  if (!found) {
    throw error(404, "Receipt not found");
  }

  const bufferCopy = new ArrayBuffer(found.bytes.byteLength);
  new Uint8Array(bufferCopy).set(found.bytes);

  return new Response(bufferCopy, {
    status: 200,
    headers: {
      "content-type": found.mimeType,
      "content-disposition": `inline; filename="${filename}"`,
      "cache-control": "private, max-age=3600",
      "x-content-type-options": "nosniff",
    },
  });
};
