import type { HttpTransport } from "../core/transport";
import type { AuditEvent } from "../types";

export interface AuditQueryParams {
  limit?: number;
  offset?: number;
}

export class AuditService {
  constructor(private readonly transport: HttpTransport) {}

  public async listRecent(params?: AuditQueryParams): Promise<AuditEvent[]> {
    return this.transport.request<AuditEvent[]>("/api/v1/admin/audit", {
      query: {
        limit: params?.limit,
        offset: params?.offset,
      },
    });
  }

  public async listByProduct(productId: string, params?: AuditQueryParams): Promise<AuditEvent[]> {
    return this.transport.request<AuditEvent[]>(`/api/v1/admin/audit/products/${productId}`, {
      query: {
        limit: params?.limit,
        offset: params?.offset,
      },
    });
  }

  public async listByOrganization(orgId: string, params?: AuditQueryParams): Promise<AuditEvent[]> {
    return this.transport.request<AuditEvent[]>(`/api/v1/admin/audit/organizations/${orgId}`, {
      query: {
        limit: params?.limit,
        offset: params?.offset,
      },
    });
  }
}
