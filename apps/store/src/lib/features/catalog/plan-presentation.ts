import { getText, type App, type Subscription } from "@mulverse/catalog";
import {
  formatStoreCreditAmount,
  formatStoreDuration,
  formatStoreWarranty,
  resolveOfferDataOrigin,
} from "#lib/catalog-format.js";
import type { StoreLocale } from "#lib/i18n.js";

function comparable(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/(\d+(?:[.,]\d+)?)\s*\$/g, "$$$1")
    .replace(/[\u064b-\u065f\u200e\u200f\u2066-\u2069]/g, "")
    .replace(/[\s.,،:؛·—–_*!?؟()]+/gu, " ")
    .trim();
}

function containsFact(text: string, value: string): boolean {
  const fact = comparable(value);
  return Boolean(fact && ` ${comparable(text)} `.includes(` ${fact} `));
}

// Strip a complete brand prefix only. A brand-only name still needs a selectable label.
export function planTitle(name: string, brand: string): string {
  const title = name.trim();
  const prefix = brand.trim();
  if (!prefix || !title.toLowerCase().startsWith(prefix.toLowerCase()))
    return title;
  const rest = title.slice(prefix.length);
  if (!/^[\s:·—–-]/u.test(rest)) return title;
  return rest.replace(/^[\s:·—–-]+/u, "") || title;
}

export function presentPlan(
  app: Pick<App, "name" | "attributes" | "details">,
  offer: Subscription,
  locale: StoreLocale,
) {
  const name = getText(offer.name, locale);
  const title = planTitle(name, getText(app.name, locale));
  const existing = [name];
  const take = (text?: string) => {
    const value = text?.trim();
    if (!value || existing.some((prior) => containsFact(prior, value))) return;
    existing.push(value);
    return value;
  };
  const confirmed = resolveOfferDataOrigin(offer) === "confirmed";
  const account = offer.attributes?.find((attr) => attr.id === "account-type");
  const facts = [
    take(formatStoreDuration(offer.duration, locale)),
    take(formatStoreCreditAmount(offer.creditValue, locale)),
    take(account && getText(account.value, locale)),
    take(confirmed ? formatStoreWarranty(offer.warranty, locale) : undefined),
  ].filter((value): value is string => Boolean(value));

  const attributes: { label: string; value: string }[] = [];
  const hidden = new Set([
    "category",
    "data-mode",
    "provider-code",
    "supplier-code",
    "deal",
  ]);
  const seen = new Set<string>();
  for (const attr of [...(offer.attributes ?? []), ...(app.attributes ?? [])]) {
    if (hidden.has(attr.id) || seen.has(attr.id)) continue;
    const value = take(getText(attr.value, locale));
    if (value) attributes.push({ label: getText(attr.label, locale), value });
    seen.add(attr.id);
  }

  const features: string[] = [];
  for (const line of offer.features ?? []) {
    const text = getText(line, locale).trim();
    const value = text.replace(/^[^:：]{1,40}[:：]\s*/u, "");
    if (existing.some((prior) => containsFact(prior, value))) continue;
    if (take(text)) features.push(text);
  }

  const description = take(
    offer.description && getText(offer.description, locale),
  );
  const sections = [offer.details, offer.terms, app.details].flatMap(
    (section) => {
      if (!section) return [];
      const content = getText(section.content, locale).replace(
        /^#{1,6}\s+[^\n]*(?:\n|$)/,
        "",
      );
      return take(content) ? [section] : [];
    },
  );
  const instructions = [
    offer.fulfillment?.activation,
    offer.fulfillment?.delivery,
    confirmed && offer.fulfillment?.compensation,
    confirmed && offer.warranty?.notes,
  ].flatMap((value) => {
    const text = take(value ? getText(value, locale) : undefined);
    return text ? [text] : [];
  });
  const isTrial =
    offer.offerKind === "trial" ||
    Boolean(offer.attributes?.some((attr) => attr.id === "trial"));
  const providerName = offer.providerName?.trim() || undefined;
  const hasDetails = Boolean(
    description ||
      attributes.length ||
      features.length ||
      sections.length ||
      instructions.length,
  );
  return {
    title,
    facts,
    description,
    attributes,
    features,
    sections,
    instructions,
    hasDetails,
    isTrial,
    offerKind: offer.offerKind,
    providerName,
    contentSource: offer.contentSource,
  };
}
