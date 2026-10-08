/**
 * Core domain types matching the Mulverse Platform schema and domain model.
 */

// ─── Products & Organization ──────────────────────────────────────────────────

export type ProductType =
  | "desktop_application"
  | "web_application"
  | "saas"
  | "api"
  | "service"
  | "library";

export type ProductStatus = "active" | "disabled" | "archived";

export interface Product {
  id: string;
  stable_key: string;
  name: string;
  slug: string;
  description: string | null;
  status: ProductStatus;
  product_type: ProductType;
  created_at: string;
  updated_at: string;
}

export type OrganizationStatus = "active" | "suspended" | "terminated";
export type ProductOrganizationStatus = "active" | "suspended" | "terminated";

export interface Organization {
  id: string;
  name: string;
  slug: string;
  status: OrganizationStatus;
  created_at: string;
  updated_at: string;
}

export interface ProductOrganization {
  id: string;
  product_id: string;
  organization_id: string;
  status: ProductOrganizationStatus;
  environment: string | null;
  created_at: string;
  updated_at: string;
}

// ─── Users & Identity ────────────────────────────────────────────────────────

export type UserStatus = "active" | "invited" | "suspended" | "deactivated";

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  display_name: string | null;
  avatar_url: string | null;
  phone_number: string | null;
  status: UserStatus;
  email_verified: boolean;
  mfa_enabled: boolean;
  locale: string;
  timezone: string;
  last_login_at: string | null;
  last_login_ip: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserSession {
  id: string;
  user_id: string;
  token_hash: string;
  device_info: string | null;
  ip_address: string | null;
  user_agent: string | null;
  is_revoked: boolean;
  expires_at: string;
  created_at: string;
  last_active_at: string;
}

// ─── Employees & Departments ─────────────────────────────────────────────────

export type EmploymentType = "full_time" | "part_time" | "contractor" | "intern";
export type EmploymentStatus = "active" | "on_leave" | "probation" | "terminated";

export interface Department {
  id: string;
  organization_id: string;
  parent_department_id: string | null;
  name: string;
  code: string;
  description: string | null;
  status: "active" | "disabled";
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: string;
  organization_id: string;
  user_id: string | null;
  department_id: string | null;
  manager_id: string | null;
  employee_number: string;
  first_name: string;
  last_name: string;
  job_title: string;
  work_email: string;
  work_phone: string | null;
  employment_type: EmploymentType;
  employment_status: EmploymentStatus;
  hire_date: string;
  termination_date: string | null;
  created_at: string;
  updated_at: string;
}

// ─── RBAC & Organization Memberships ─────────────────────────────────────────

export type MembershipStatus = "active" | "suspended" | "invited";

export interface OrganizationMembership {
  id: string;
  organization_id: string;
  user_id: string;
  employee_id: string | null;
  status: MembershipStatus;
  joined_at: string;
  invited_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  organization_id: string | null;
  product_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  is_system: boolean;
  created_at: string;
  updated_at: string;
}

export interface Permission {
  id: string;
  resource: string;
  action: string;
  scope: string;
  description: string | null;
  created_at: string;
}

export interface OrganizationInvitation {
  id: string;
  organization_id: string;
  email: string;
  role_id: string;
  invited_by: string;
  status: "pending" | "accepted" | "expired" | "revoked";
  expires_at: string;
  created_at: string;
  accepted_at: string | null;
}

// ─── Catalog (Editions & Plans) ──────────────────────────────────────────────

export type CatalogItemStatus = "active" | "deprecated" | "disabled";

export interface ProductEdition {
  id: string;
  product_id: string;
  stable_key: string;
  name: string;
  description: string | null;
  status: CatalogItemStatus;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductPlan {
  id: string;
  product_id: string;
  edition_id: string;
  stable_key: string;
  name: string;
  description: string | null;
  status: CatalogItemStatus;
  display_order: number;
  created_at: string;
  updated_at: string;
}

// ─── Capability Catalog (Entitlements & Limits) ──────────────────────────────

export type EntitlementType = "boolean" | "limit" | "tier";
export type DefinitionStatus = "active" | "deprecated" | "disabled";

export interface EntitlementDefinition {
  id: string;
  product_id: string;
  stable_key: string;
  name: string;
  description: string | null;
  entitlement_type: EntitlementType;
  status: DefinitionStatus;
  created_at: string;
  updated_at: string;
}

export interface LimitDefinition {
  id: string;
  product_id: string;
  stable_key: string;
  name: string;
  description: string | null;
  unit: string | null;
  status: DefinitionStatus;
  created_at: string;
  updated_at: string;
}

// ─── Product Keys ────────────────────────────────────────────────────────────

export type ProductKeyStatus =
  | "generated"
  | "issued"
  | "activated"
  | "revoked"
  | "expired"
  | "replaced";

export interface ProductKey {
  id: string;
  product_id: string;
  edition_id: string | null;
  plan_id: string | null;
  key_hash: string;
  key_prefix: string;
  status: ProductKeyStatus;
  issued_to_organization_id: string | null;
  generated_at: string;
  issued_at: string | null;
  activated_at: string | null;
  revoked_at: string | null;
  revoked_by: string | null;
  revocation_reason: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface GeneratedKeyResponse {
  product_key: ProductKey;
  raw_key: string;
}

// ─── Licenses ────────────────────────────────────────────────────────────────

export type LicenseStatus = "active" | "suspended" | "revoked" | "expired";
export type RenewalState = "none" | "pending" | "renewed" | "lapsed";

export interface License {
  id: string;
  product_id: string;
  organization_id: string;
  product_organization_id: string;
  edition_id: string | null;
  plan_id: string | null;
  product_key_id: string | null;
  status: LicenseStatus;
  issued_at: string;
  valid_from: string;
  valid_until: string | null;
  max_version: string | null;
  min_version: string | null;
  offline_allowed: boolean;
  offline_grace_period_days: number | null;
  verification_interval_hours: number | null;
  max_activations: number | null;
  renewal_state: RenewalState;
  suspended_at: string | null;
  revoked_at: string | null;
  revoked_by: string | null;
  revocation_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface LicenseEntitlement {
  id: string;
  license_id: string;
  entitlement_definition_id: string;
  entitlement_key: string;
  granted: boolean;
  created_at: string;
}

export interface LicenseLimit {
  id: string;
  license_id: string;
  limit_definition_id: string;
  limit_key: string;
  max_value: number;
  created_at: string;
}

export interface LicenseDetails {
  license: License;
  entitlements: LicenseEntitlement[];
  limits: LicenseLimit[];
  active_activations_count: number;
}

// ─── Activations & Signed Entitlements ───────────────────────────────────────

export type ActivationStatus = "active" | "deactivated" | "revoked";

export interface Activation {
  id: string;
  license_id: string;
  product_id: string;
  organization_id: string;
  installation_id: string;
  platform: string;
  app_version: string | null;
  status: ActivationStatus;
  activated_at: string;
  last_seen_at: string | null;
  deactivated_at: string | null;
  revoked_at: string | null;
  machine_label: string | null;
  created_at: string;
  updated_at: string;
}

export interface EntitlementGrant {
  key: string;
  granted: boolean;
}

export interface LimitGrant {
  key: string;
  max_value: number;
}

export interface EntitlementPayload {
  license_id: string;
  product_key: string;
  product_id: string;
  organization_id: string;
  edition_key?: string | null;
  plan_key?: string | null;
  entitlements: EntitlementGrant[];
  limits: LimitGrant[];
  activation_id: string;
  installation_id: string;
  issued_at: string;
  valid_from: string;
  valid_until?: string | null;
  offline_allowed: boolean;
  offline_grace_period_days?: number | null;
  verification_interval_hours?: number | null;
}

export interface SignedEntitlement {
  v: number;
  kid: string;
  alg: string;
  payload: EntitlementPayload;
  sig: string;
}

export interface ActivationResponse {
  activation: Activation;
  signed_entitlement: SignedEntitlement;
}

export interface PublicKeyResponse {
  kid: string;
  algorithm: string;
  public_key_b64: string;
}

// ─── Releases & Artifacts ────────────────────────────────────────────────────

export type ChannelStatus = "active" | "disabled";
export type ReleaseStatus = "draft" | "published" | "withdrawn";
export type ArtifactStatus = "pending" | "available" | "withdrawn";

export interface ReleaseChannel {
  id: string;
  product_id: string;
  stable_key: string;
  name: string;
  description: string | null;
  status: ChannelStatus;
  display_order: number;
  created_at: string;
}

export interface Release {
  id: string;
  product_id: string;
  channel_id: string;
  version: string;
  version_major: number;
  version_minor: number;
  version_patch: number;
  version_pre: string | null;
  status: ReleaseStatus;
  release_notes: string | null;
  min_upgrade_version: string | null;
  created_at: string;
  published_at: string | null;
  withdrawn_at: string | null;
}

export interface ReleaseArtifact {
  id: string;
  release_id: string;
  platform: string;
  architecture: string;
  file_name: string;
  storage_path: string;
  checksum_sha256: string;
  signature: string | null;
  file_size_bytes: number;
  status: ArtifactStatus;
  created_at: string;
}

export interface CheckUpdateResponse {
  update_available: boolean;
  current_version: string;
  latest_version: string | null;
  release_notes: string | null;
  published_at: string | null;
  artifact: ReleaseArtifact | null;
}

// ─── Audit Events ────────────────────────────────────────────────────────────

export interface AuditEvent {
  id: string;
  event_type: string;
  actor_id: string | null;
  actor_type: string | null;
  product_id: string | null;
  organization_id: string | null;
  resource_type: string;
  resource_id: string;
  action: string;
  details: string | null;
  ip_address: string | null;
  timestamp: string;
}
