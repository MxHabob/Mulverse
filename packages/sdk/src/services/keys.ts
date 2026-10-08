import type { HttpTransport } from "../core/transport";
import type { GeneratedKeyResponse, ProductKey } from "../types";

export interface GenerateKeyParams {
  edition_id?: string;
  plan_id?: string;
  issued_to_organization_id?: string;
  validity_days?: number;
}

export interface RevokeKeyParams {
  reason: string;
  revoked_by?: string;
}

export class KeysService {
  constructor(private readonly transport: HttpTransport) {}

  public async listByProduct(productId: string): Promise<ProductKey[]> {
    return this.transport.request<ProductKey[]>(`/api/v1/admin/products/${productId}/keys`);
  }

  public async listByOrganization(orgId: string): Promise<ProductKey[]> {
    return this.transport.request<ProductKey[]>(`/api/v1/admin/organizations/${orgId}/keys`);
  }

  public async generate(productId: string, params: GenerateKeyParams): Promise<GeneratedKeyResponse> {
    return this.transport.request<GeneratedKeyResponse>(`/api/v1/admin/products/${productId}/keys`, {
      method: "POST",
      body: params,
    });
  }

  public async get(id: string): Promise<ProductKey> {
    return this.transport.request<ProductKey>(`/api/v1/admin/keys/${id}`);
  }

  public async revoke(id: string, params: RevokeKeyParams): Promise<ProductKey> {
    return this.transport.request<ProductKey>(`/api/v1/admin/keys/${id}/revoke`, {
      method: "POST",
      body: params,
    });
  }
}
