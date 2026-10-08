import type { HttpTransport } from "../core/transport";
import type {
  DefinitionStatus,
  EntitlementDefinition,
  EntitlementType,
  LimitDefinition,
} from "../types";

export interface CreateEntitlementParams {
  stable_key: string;
  name: string;
  description?: string | null;
  entitlement_type: EntitlementType;
}

export interface UpdateEntitlementParams {
  name?: string;
  description?: string | null;
  status?: DefinitionStatus;
}

export interface CreateLimitParams {
  stable_key: string;
  name: string;
  description?: string | null;
  unit?: string | null;
}

export interface UpdateLimitParams {
  name?: string;
  description?: string | null;
  unit?: string | null;
  status?: DefinitionStatus;
}

export class EntitlementsService {
  constructor(private readonly transport: HttpTransport) {}

  public async listEntitlements(productId: string): Promise<EntitlementDefinition[]> {
    return this.transport.request<EntitlementDefinition[]>(`/api/v1/admin/products/${productId}/entitlements`);
  }

  public async createEntitlement(
    productId: string,
    params: CreateEntitlementParams
  ): Promise<EntitlementDefinition> {
    return this.transport.request<EntitlementDefinition>(
      `/api/v1/admin/products/${productId}/entitlements`,
      {
        method: "POST",
        body: params,
      }
    );
  }

  public async getEntitlement(id: string): Promise<EntitlementDefinition> {
    return this.transport.request<EntitlementDefinition>(`/api/v1/admin/entitlements/${id}`);
  }

  public async updateEntitlement(
    id: string,
    params: UpdateEntitlementParams
  ): Promise<EntitlementDefinition> {
    return this.transport.request<EntitlementDefinition>(`/api/v1/admin/entitlements/${id}`, {
      method: "PUT",
      body: params,
    });
  }

  public async listLimits(productId: string): Promise<LimitDefinition[]> {
    return this.transport.request<LimitDefinition[]>(`/api/v1/admin/products/${productId}/limits`);
  }

  public async createLimit(productId: string, params: CreateLimitParams): Promise<LimitDefinition> {
    return this.transport.request<LimitDefinition>(`/api/v1/admin/products/${productId}/limits`, {
      method: "POST",
      body: params,
    });
  }

  public async getLimit(id: string): Promise<LimitDefinition> {
    return this.transport.request<LimitDefinition>(`/api/v1/admin/limits/${id}`);
  }

  public async updateLimit(id: string, params: UpdateLimitParams): Promise<LimitDefinition> {
    return this.transport.request<LimitDefinition>(`/api/v1/admin/limits/${id}`, {
      method: "PUT",
      body: params,
    });
  }
}
