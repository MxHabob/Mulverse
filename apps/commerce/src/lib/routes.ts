import { m } from "#lib/paraglide/messages.js";

export type CommerceResource =
  | "commerce"
  | "commerce-supplier"
  | "commerce-offers"
  | "commerce-compare"
  | "commerce-catalog"
  | "commerce-pricing"
  | "commerce-publish"
  | "settings"
  | "not-found";

const commerceRoutes: Record<string, CommerceResource> = {
  "/": "commerce",
  "/suppliers": "commerce",
  "/offers": "commerce-offers",
  "/compare": "commerce-compare",
  "/catalog": "commerce-catalog",
  "/pricing": "commerce-pricing",
  "/publish": "commerce-publish",
  "/settings": "settings",
  "/account": "settings",
};

export function resolveCommerceResource(path: string): CommerceResource {
  const normalizedPath = path.length > 1 ? path.replace(/\/+$/, "") : path;
  const exact = commerceRoutes[normalizedPath];
  if (exact) return exact;
  if (normalizedPath.startsWith("/suppliers/")) return "commerce-supplier";
  return "not-found";
}

export function resolveCommerceTitle(resource: CommerceResource): string {
  const titles: Record<CommerceResource, () => string> = {
    commerce: m.dashboard_commerce_suppliers,
    "commerce-supplier": m.commerce_supplier_workspace,
    "commerce-offers": () => "Offers & Launch Deals",
    "commerce-compare": m.dashboard_commerce_compare,
    "commerce-catalog": m.dashboard_commerce_catalog,
    "commerce-pricing": m.dashboard_commerce_pricing,
    "commerce-publish": m.dashboard_commerce_publish,
    settings: m.dashboard_settings,
    "not-found": m.dashboard_not_found,
  };
  return titles[resource]();
}
