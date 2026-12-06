import { getServerEnv } from "#lib/server/server-env.js";
import {
  extractOrderCurrencyFromUrl,
  verifySignedOrderQuery,
} from "#lib/server/order-signing.js";
import { resolveReceiptDisplayUrl } from "#lib/server/receipt-storage.js";
import { resolveActiveStoreCatalog } from "#lib/server/store-mode.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url, request, cookies }) => {
  const queryCurrency = extractOrderCurrencyFromUrl(url);
  const mergedEnv = getServerEnv();
  const {
    catalog,
    currencyMatrix,
    fxRates,
  } = await resolveActiveStoreCatalog({
    hostname: url.hostname,
    isDev: Boolean(import.meta.env?.DEV),
    headers: request.headers,
    preferredCurrency: queryCurrency ?? cookies.get("mulverse_currency"),
  });

  const verification = verifySignedOrderQuery({
    url,
    catalog,
    currencyMatrix,
    fxRates,
    env: mergedEnv,
  });

  const receiptImageUrl = verification.validSignature
    ? resolveReceiptDisplayUrl(verification.receiptRef, mergedEnv)
    : undefined;

  return {
    verification,
    receiptImageUrl,
  };
};
