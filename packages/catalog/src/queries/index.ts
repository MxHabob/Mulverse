import { createLogoSvg } from "../shared/assets/create-logo.js";
import { isSvgMarkup, svgToDataUri } from "../shared/assets/svg.js";
import { validateCatalog } from "../shared/validate.js";
import type {
  App,
  AppAssets,
  AppFilters,
  Catalog,
  Image,
  Locale,
  Logo,
  Subscription,
  SubscriptionFilters,
  SubscriptionStatus,
  SubscriptionWithApp,
  Text,
} from "../shared/types.js";

export { validateCatalog };

const defaultCatalog: Catalog = { categories: [], apps: [] };

const searchCache = new WeakMap<App, string>();

export function getText(value: Text, locale: Locale = "ar"): string {
  if (typeof value === "string") return value;
  return value[locale] ?? Object.values(value).find(Boolean) ?? "";
}

function textVariants(value: Text): string[] {
  return typeof value === "string"
    ? [value]
    : Object.values(value).filter(
        (entry): entry is string => entry !== undefined,
      );
}

function normalize(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/\p{M}/gu, "")
    .replace(/[أإآ]/g, "ا")
    .toLocaleLowerCase("ar")
    .trim();
}

function searchableText(app: App): string {
  const cached = searchCache.get(app);
  if (cached !== undefined) return cached;

  const values = [
    app.slug,
    ...(app.aliases ?? []),
    ...textVariants(app.name),
    ...textVariants(app.description),
    ...(app.offerGroups ?? []).flatMap((group) => textVariants(group.label)),
    ...(app.details ? textVariants(app.details.content) : []),
    ...(app.attributes ?? []).flatMap((attribute) => [
      ...textVariants(attribute.label),
      ...textVariants(attribute.value),
    ]),
    ...app.subscriptions.flatMap((subscription) => [
      ...textVariants(subscription.name),
      ...(subscription.creditValue
        ? [
            `$${subscription.creditValue.amount}`,
            String(subscription.creditValue.amount),
          ]
        : []),
      ...(subscription.description
        ? textVariants(subscription.description)
        : []),
      ...(subscription.details
        ? textVariants(subscription.details.content)
        : []),
      ...(subscription.features ?? []).flatMap(textVariants),
      ...(subscription.attributes ?? []).flatMap((attribute) => [
        ...textVariants(attribute.label),
        ...textVariants(attribute.value),
      ]),
    ]),
    ...app.searchTerms,
  ];
  const normalized = normalize(values.join(" "));
  searchCache.set(app, normalized);
  return normalized;
}

export function filterApps(
  apps: readonly App[],
  filters: AppFilters = {},
): App[] {
  const terms = normalize(filters.query ?? "")
    .split(/\s+/)
    .filter(Boolean);

  return apps
    .filter((app) => {
      if (filters.categoryId && app.categoryId !== filters.categoryId)
        return false;
      if (filters.status && app.status !== filters.status) return false;
      if (
        !filters.includeDrafts &&
        app.status === "draft" &&
        filters.status !== "draft"
      )
        return false;
      if (filters.featuredOnly && !app.featured) return false;
      if (!terms.length) return true;

      const haystack = searchableText(app);
      return terms.every((term) => haystack.includes(term));
    })
    .sort((left, right) => left.order - right.order);
}

export function getApps(
  filters: AppFilters = {},
  catalog: Catalog = defaultCatalog,
): App[] {
  return filterApps(catalog.apps, filters);
}

export function getApp(
  slugOrAlias: string,
  catalog: Catalog = defaultCatalog,
): App | undefined {
  return catalog.apps.find(
    (app) =>
      app.slug === slugOrAlias ||
      app.id === slugOrAlias ||
      app.aliases?.includes(slugOrAlias),
  );
}

function withApp(app: App, subscription: Subscription): SubscriptionWithApp {
  return {
    ...subscription,
    appId: app.id,
    appSlug: app.slug,
    appName: app.name,
  };
}

export function getSubscriptions(
  filters: SubscriptionFilters = {},
  catalog: Catalog = defaultCatalog,
): SubscriptionWithApp[] {
  return catalog.apps.flatMap((app) =>
    app.subscriptions
      .filter((subscription) => {
        if (
          filters.appSlug &&
          app.slug !== filters.appSlug &&
          !app.aliases?.includes(filters.appSlug)
        ) {
          return false;
        }
        if (filters.status && subscription.status !== filters.status) {
          return false;
        }
        if (filters.groupId && subscription.groupId !== filters.groupId) {
          return false;
        }
        return true;
      })
      .map((subscription) => withApp(app, subscription)),
  );
}

export function getSubscriptionsByApp(
  appSlug: string,
  catalog: Catalog = defaultCatalog,
): SubscriptionWithApp[] {
  return getSubscriptions({ appSlug }, catalog);
}

export function getSubscriptionsByStatus(
  status: SubscriptionStatus,
  catalog: Catalog = defaultCatalog,
): SubscriptionWithApp[] {
  return getSubscriptions({ status }, catalog);
}

export function getSubscription(
  appSlug: string,
  subscriptionId: string,
  catalog: Catalog = defaultCatalog,
): SubscriptionWithApp | undefined {
  const app = getApp(appSlug, catalog);
  const subscription = app?.subscriptions.find(
    (entry) => entry.id === subscriptionId,
  );
  return app && subscription ? withApp(app, subscription) : undefined;
}

function logoFor(app: App, locale: Locale): Logo {
  const svg =
    app.assets?.logoSvg ?? createLogoSvg(app.brand, getText(app.name, locale));
  if (!isSvgMarkup(svg)) {
    throw new TypeError(
      `App "${app.slug}" has a logo without a valid SVG root.`,
    );
  }

  return {
    format: "image/svg+xml",
    svg,
    dataUri: svgToDataUri(svg),
    alt: getText(app.name, locale),
  };
}

export function getLogo(
  appSlug: string,
  locale: Locale = "ar",
  catalog: Catalog = defaultCatalog,
): Logo | undefined {
  const app = getApp(appSlug, catalog);
  return app ? logoFor(app, locale) : undefined;
}

function appImages(app: App): readonly Image[] {
  return app.assets?.images ?? [];
}

export function getImages(
  appSlug: string,
  catalog: Catalog = defaultCatalog,
): readonly Image[] | undefined {
  const app = getApp(appSlug, catalog);
  return app ? appImages(app) : undefined;
}

export function getAppAssets(
  appSlug: string,
  locale: Locale = "ar",
  catalog: Catalog = defaultCatalog,
): AppAssets | undefined {
  const app = getApp(appSlug, catalog);
  if (!app) return undefined;
  return { logo: logoFor(app, locale), images: appImages(app) };
}

export function getSubscriptionImages(
  appSlug: string,
  subscriptionId: string,
  catalog: Catalog = defaultCatalog,
): readonly Image[] | undefined {
  const subscription = getApp(appSlug, catalog)?.subscriptions.find(
    (entry) => entry.id === subscriptionId,
  );
  if (!subscription) return undefined;
  return subscription.assets?.images ?? [];
}
