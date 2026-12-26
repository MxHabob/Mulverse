import {
  computeOrderSnapshotDigest,
  extractOrderCurrencyFromUrl,
  verifyApprovalCertificate,
  verifySignedOrderQuery,
} from "#lib/server/order-signing.js";
import { getServerEnv } from "#lib/server/server-env.js";
import { resolveActiveStoreCatalog } from "#lib/server/store-mode.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url, request, cookies }) => {
  const queryCurrency = extractOrderCurrencyFromUrl(url);
  const mergedEnv = getServerEnv();
  const { catalog, currencyMatrix, fxRates } = await resolveActiveStoreCatalog({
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

  const expectedDigest =
    verification.validSignature &&
    verification.orderId &&
    verification.appSlug &&
    verification.offerId &&
    verification.calculation
      ? computeOrderSnapshotDigest({
          orderId: verification.orderId,
          appSlug: verification.appSlug,
          offerId: verification.offerId,
          quantity: verification.quantity,
          currency: verification.currency,
          totalAmount: verification.calculation.total,
        })
      : undefined;

  const certificate = verification.validSignature
    ? verifyApprovalCertificate(
        url.searchParams.get("cert"),
        verification.orderId,
        mergedEnv,
        expectedDigest,
      )
    : null;

  return {
    verification,
    certificate,
  };
};
