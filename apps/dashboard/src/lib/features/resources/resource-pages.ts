import type { DashboardResource } from "#lib/queries.js";

type Column = {
  key: string;
  label: string;
  date?: boolean;
  status?: boolean;
  id?: boolean;
  person?: boolean;
};

export type ApplicationResourcePage = {
  resource: DashboardResource;
  title: string;
  description: string;
  columns: Column[];
};

export const applicationResourcePages = {
  customers: {
    resource: "customers",
    title: "Customers",
    description: "Customers connected to this application.",
    columns: [
      { key: "name", label: "Customer" },
      { key: "slug", label: "Slug" },
      { key: "created_at", label: "Added", date: true },
      { key: "status", label: "Status", status: true },
    ],
  },
  editions: {
    resource: "editions",
    title: "Editions",
    description: "Product editions available for this application.",
    columns: [
      { key: "name", label: "Name" },
      { key: "stable_key", label: "Identifier" },
      { key: "description", label: "Description" },
      { key: "status", label: "Status", status: true },
      { key: "created_at", label: "Created", date: true },
    ],
  },
  plans: {
    resource: "plans",
    title: "Plans",
    description: "Commercial plans available for this application.",
    columns: [
      { key: "name", label: "Plan" },
      { key: "stable_key", label: "Identifier" },
      { key: "display_order", label: "Order" },
      { key: "status", label: "Status", status: true },
    ],
  },
  entitlements: {
    resource: "entitlements",
    title: "Entitlements",
    description:
      "Define boolean and tier-based capabilities for this application.",
    columns: [
      { key: "name", label: "Entitlement" },
      { key: "stable_key", label: "Identifier" },
      { key: "entitlement_type", label: "Type" },
      { key: "description", label: "Description" },
      { key: "status", label: "Status", status: true },
    ],
  },
  limits: {
    resource: "limits",
    title: "Usage limits",
    description: "Define measurable limits enforced by licenses and plans.",
    columns: [
      { key: "name", label: "Limit" },
      { key: "stable_key", label: "Identifier" },
      { key: "unit", label: "Unit" },
      { key: "description", label: "Description" },
      { key: "status", label: "Status", status: true },
    ],
  },
  licenses: {
    resource: "licenses",
    title: "Licenses",
    description: "Manage issued licenses and their validity.",
    columns: [
      { key: "id", label: "License ID", id: true },
      { key: "customer_name", label: "Customer" },
      { key: "issued_at", label: "Issued", date: true },
      { key: "valid_until", label: "Valid until", date: true },
      { key: "status", label: "Status", status: true },
    ],
  },
  keys: {
    resource: "keys",
    title: "Application keys",
    description: "Create and manage application activation keys.",
    columns: [
      { key: "key_prefix", label: "Key" },
      { key: "key_type", label: "Type" },
      { key: "issued_to_customer_id", label: "Customer" },
      { key: "created_at", label: "Created", date: true },
      { key: "revoked_at", label: "Revoked", date: true },
    ],
  },
  releases: {
    resource: "releases",
    title: "Releases",
    description: "Track application versions and delivery channels.",
    columns: [
      { key: "version", label: "Version" },
      { key: "channel_name", label: "Channel" },
      { key: "created_at", label: "Created", date: true },
      { key: "published_at", label: "Published", date: true },
      { key: "status", label: "Status", status: true },
    ],
  },
  trials: {
    resource: "trials",
    title: "Trials",
    description: "Monitor trial registrations and expiry.",
    columns: [
      { key: "machine_label", label: "Device" },
      { key: "platform", label: "Platform" },
      { key: "trial_started_at", label: "Started", date: true },
      { key: "trial_expires_at", label: "Expires", date: true },
      { key: "status", label: "Status", status: true },
    ],
  },
} satisfies Record<string, ApplicationResourcePage>;

export function getApplicationResourcePage(
  slug: string,
): ApplicationResourcePage | undefined {
  const canonicalSlug = slug === "activations" ? "licenses" : slug;
  return Object.prototype.hasOwnProperty.call(
    applicationResourcePages,
    canonicalSlug,
  )
    ? applicationResourcePages[
        canonicalSlug as keyof typeof applicationResourcePages
      ]
    : undefined;
}
