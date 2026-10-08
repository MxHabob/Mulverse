import type { HttpTransport } from "../core/transport";
import type { Activation, License, LicenseDetails } from "../types";

export interface GrantEntitlementInput {
  entitlement_definition_id: string;
  granted: boolean;
}

export interface GrantLimitInput {
  limit_definition_id: string;
  max_value: number;
}

export interface CreateLicenseParams {
  product_id: string;
  organization_id: string;
  edition_id?: string;
  plan_id?: string;
  product_key_id?: string;
  valid_from?: string;
  valid_until?: string;
  max_version?: string;
  min_version?: string;
  offline_allowed?: boolean;
  offline_grace_period_days?: number;
  verification_interval_hours?: number;
  max_activations?: number;
  entitlements?: GrantEntitlementInput[];
  limits?: GrantLimitInput[];
}

export interface RevokeLicenseParams {
  reason: string;
  revoked_by?: string;
}

export interface RenewLicenseParams {
  new_valid_until: string;
}

export class LicensesService {
  constructor(private readonly transport: HttpTransport) {}

  public async create(params: CreateLicenseParams): Promise<LicenseDetails> {
    return this.transport.request<LicenseDetails>("/api/v1/admin/licenses", {
      method: "POST",
      body: params,
    });
  }

  public async get(id: string): Promise<LicenseDetails> {
    return this.transport.request<LicenseDetails>(`/api/v1/admin/licenses/${id}`);
  }

  public async revoke(id: string, params: RevokeLicenseParams): Promise<License> {
    return this.transport.request<License>(`/api/v1/admin/licenses/${id}/revoke`, {
      method: "POST",
      body: params,
    });
  }

  public async suspend(id: string): Promise<License> {
    return this.transport.request<License>(`/api/v1/admin/licenses/${id}/suspend`, {
      method: "POST",
    });
  }

  public async renew(id: string, params: RenewLicenseParams): Promise<License> {
    return this.transport.request<License>(`/api/v1/admin/licenses/${id}/renew`, {
      method: "POST",
      body: params,
    });
  }

  public async listByProduct(productId: string): Promise<License[]> {
    return this.transport.request<License[]>(`/api/v1/admin/products/${productId}/licenses`);
  }

  public async listByOrganization(orgId: string): Promise<License[]> {
    return this.transport.request<License[]>(`/api/v1/admin/organizations/${orgId}/licenses`);
  }

  public async listActivations(licenseId: string): Promise<Activation[]> {
    return this.transport.request<Activation[]>(`/api/v1/admin/licenses/${licenseId}/activations`);
  }
}
