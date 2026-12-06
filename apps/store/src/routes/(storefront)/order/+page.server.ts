import { verifySignedOrderQuery } from "#lib/server/order-signing.js";
import { resolveActiveStoreCatalog } from "#lib/server/store-mode.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url, request, cookies }) => {
  const queryCurrency = url.searchParams.get("c");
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
  });

  return {
    verification,
  };
};
