import type { App, OfferCalculation, Subscription } from "@mulverse/catalog";
import type {
  SignedOrderLinkRequest,
  SignedOrderLinkResponse,
} from "#lib/client/store-client.js";

export function selectCheckoutOffer(
  ordered: readonly Subscription[],
  requested?: string | null,
) {
  return requested == null
    ? ordered[0]
    : ordered.find((offer) => offer.id === requested);
}

// Only the customer-facing terms travel with the receipt. Keep live inventory separate.
export function orderDetails(
  app: App,
  offer: Subscription,
  calculation: OfferCalculation,
) {
  return {
    appName: app.name,
    offerName: offer.name,
    duration: offer.duration,
    creditValue: offer.creditValue,
    warranty: offer.warranty,
    accountType: offer.attributes?.find((a) => a.id === "account-type")?.value,
    bonusUnits: calculation.bonusUnits,
  };
}

export type OrderDetails = ReturnType<typeof orderDetails>;

export function checkoutTerms(
  app: App,
  offer: Subscription,
  calculation: OfferCalculation,
) {
  return JSON.stringify({
    ...orderDetails(app, offer, calculation),
    supplier:
      offer.supplierCode ??
      offer.attributes?.find((a) => a.id === "supplier-code")?.value,
    fulfillment: offer.fulfillment,
    unitPrice: calculation.unitPrice,
    discountAmount: calculation.discountAmount,
    total: calculation.total,
    currency: calculation.currency,
    quantity: calculation.quantity,
  });
}

export async function submitCheckoutOrder(
  request: SignedOrderLinkRequest,
  createLink: (
    request: SignedOrderLinkRequest,
  ) => Promise<SignedOrderLinkResponse | null>,
  browser: { sessionStorage: Pick<Storage, "getItem" | "setItem"> },
) {
  const key = "mv_dispatched_order_v2";
  const selection = JSON.stringify(request);
  let previous:
    | { selection: string; ts: number; link: SignedOrderLinkResponse }
    | undefined;
  try {
    previous = JSON.parse(browser.sessionStorage.getItem(key) ?? "null");
  } catch {
    // Storage may be disabled.
  }
  const reuse =
    previous?.selection === selection &&
    previous.link?.telegramDispatched === true &&
    Boolean(previous.link.url && previous.link.orderId) &&
    Date.now() - previous.ts < 10 * 60_000;
  // Recheck current availability and terms even on a repeated click.
  const link = await createLink({ ...request, dispatch: !reuse }).catch(
    () => null,
  );
  if (!link?.url || !link.orderId) return null;
  if (reuse && previous) return previous.link;
  if (link.telegramDispatched) {
    try {
      browser.sessionStorage.setItem(
        key,
        JSON.stringify({ selection, ts: Date.now(), link }),
      );
    } catch {
      // A verified order can still be opened when storage is unavailable.
    }
  }
  return link;
}
