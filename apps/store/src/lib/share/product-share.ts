import {
  type App,
  getCompareAtSavingsPercent,
  getText,
  type Subscription,
} from "@mulverse/catalog";
import {
  formatStoreDuration,
  formatStorePrice,
  formatStoreWarranty,
  resolveOfferDataOrigin,
} from "#lib/catalog-format.js";
import { buildStoreProductUrl } from "#lib/config/site-config.js";
import type { StoreLocale } from "#lib/i18n.js";

export type ProductSharePayload = {
  appName: string;
  offerName?: string;
  title: string;
  durationText?: string;
  priceText?: string;
  compareAtText?: string;
  savingsPercent: number;
  warrantyText?: string;
  url: string;
  displayUrl: string;
  caption: string;
  message: string;
};

export type SocialShareTargetId =
  | "whatsapp"
  | "telegram"
  | "x"
  | "facebook"
  | "email";

export type SocialShareLinks = Record<SocialShareTargetId, string>;

/**
 * Builds an organized, leak-free, platform-ready share payload targeting either
 * the exact currently selected package (`offer`) or the general product page.
 */
export function buildProductSharePayload(params: {
  app: App;
  offer?: Subscription;
  includeOffer: boolean;
  siteOrigin: string;
  locale: StoreLocale;
  isPreviewMode?: boolean;
}): ProductSharePayload {
  const {
    app,
    offer,
    includeOffer,
    siteOrigin,
    locale,
    isPreviewMode = false,
  } = params;

  const appName = getText(app.name, locale);
  const appDescription = getText(app.description, locale);
  const activeOffer = includeOffer && offer ? offer : undefined;

  const url = buildStoreProductUrl(
    siteOrigin,
    app.slug,
    activeOffer ? activeOffer.id : undefined,
  );
  const displayUrl = url.replace(/^https?:\/\//i, "");

  if (!activeOffer) {
    const inviteLine =
      locale === "ar"
        ? `تصفح الباقات المتوفرة عبر مالفيرس:`
        : `Explore available plans on Mulverse:`;
    const caption = [appName, appDescription, inviteLine]
      .filter((line) => line.trim().length > 0)
      .join("\n");
    return {
      appName,
      title: appName,
      savingsPercent: 0,
      url,
      displayUrl,
      caption,
      message: `${caption}\n${url}`,
    };
  }

  const offerName = getText(activeOffer.name, locale);
  const title = `${appName} — ${offerName}`;
  const isDisplayablePrice =
    resolveOfferDataOrigin(activeOffer) === "confirmed" || isPreviewMode;

  const durationText = formatStoreDuration(activeOffer.duration, locale);
  const priceText = isDisplayablePrice
    ? formatStorePrice(activeOffer.price, locale)
    : undefined;
  const savingsPercent =
    isDisplayablePrice && activeOffer.compareAtPrice
      ? getCompareAtSavingsPercent(activeOffer)
      : 0;
  const compareAtText =
    isDisplayablePrice &&
    activeOffer.compareAtPrice &&
    savingsPercent > 0 &&
    activeOffer.price &&
    activeOffer.compareAtPrice.amount > activeOffer.price.amount
      ? formatStorePrice(activeOffer.compareAtPrice, locale)
      : undefined;
  const warrantyText =
    resolveOfferDataOrigin(activeOffer) === "confirmed"
      ? formatStoreWarranty(activeOffer.warranty, locale)
      : undefined;

  const lines: string[] = [title];
  if (priceText) {
    const priceDetail =
      compareAtText && savingsPercent > 0
        ? locale === "ar"
          ? `${priceText} (بدلًا من ${compareAtText} · خصم ${savingsPercent}%)`
          : `${priceText} (was ${compareAtText} · save ${savingsPercent}%)`
        : priceText;
    const priceRow = durationText
      ? locale === "ar"
        ? `المدة: ${durationText} | السعر: ${priceDetail}`
        : `Duration: ${durationText} | Price: ${priceDetail}`
      : locale === "ar"
        ? `السعر: ${priceDetail}`
        : `Price: ${priceDetail}`;
    lines.push(priceRow);
  } else if (durationText) {
    lines.push(
      locale === "ar" ? `المدة: ${durationText}` : `Duration: ${durationText}`,
    );
  }

  if (warrantyText) {
    lines.push(
      locale === "ar" ? `الضمان: ${warrantyText}` : `Warranty: ${warrantyText}`,
    );
  }

  lines.push(
    locale === "ar"
      ? "اطلبها مباشرة عبر مالفيرس:"
      : "Order directly from Mulverse:",
  );

  const caption = lines.join("\n");
  return {
    appName,
    offerName,
    title,
    durationText,
    priceText,
    compareAtText,
    savingsPercent,
    warrantyText,
    url,
    displayUrl,
    caption,
    message: `${caption}\n${url}`,
  };
}

/**
 * Generates clean, platform-specific share URLs without duplicate URL text.
 */
export function buildSocialShareLinks(
  payload: Pick<ProductSharePayload, "url" | "caption" | "message"> & {
    title?: string;
  },
): SocialShareLinks {
  const emailSubject =
    payload.title ?? payload.caption.split("\n")[0] ?? "Mulverse";
  return {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(payload.message)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(payload.url)}&text=${encodeURIComponent(payload.caption)}`,
    x: `https://x.com/intent/tweet?url=${encodeURIComponent(payload.url)}&text=${encodeURIComponent(payload.caption)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(payload.url)}&quote=${encodeURIComponent(payload.caption)}`,
    email: `mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(payload.message)}`,
  };
}

/**
 * Copies text to clipboard using Navigator Clipboard API with an offscreen textarea fallback
 * so copying stays reliable even on non-HTTPS LAN previews or restricted browser contexts.
 */
export async function copyShareText(text: string): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.insetInlineStart = "-9999px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, text.length);
  let succeeded = false;
  try {
    succeeded = document.execCommand("copy");
  } catch {
    succeeded = false;
  } finally {
    textarea.remove();
  }
  return succeeded;
}
