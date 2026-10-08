import type { HttpTransport } from "../core/transport";
import type { Organization, OrganizationStatus, ProductOrganization } from "../types";

export interface CreateOrganizationParams {
  name: string;
  slug: string;
}

export interface UpdateOrganizationParams {
  name?: string;
  status?: OrganizationStatus;
}

export interface AttachProductParams {
  product_id: string;
  environment?: string;
}

export class OrganizationsService {
  constructor(private readonly transport: HttpTransport) {}

  public async list(): Promise<Organization[]> {
    return this.transport.request<Organization[]>("/api/v1/admin/organizations");
  }

  public async get(id: string): Promise<Organization> {
    return this.transport.request<Organization>(`/api/v1/admin/organizations/${id}`);
  }

  public async create(params: CreateOrganizationParams): Promise<Organization> {
    return this.transport.request<Organization>("/api/v1/admin/organizations", {
      method: "POST",
      body: params,
    });
  }

  public async update(id: string, params: UpdateOrganizationParams): Promise<Organization> {
    return this.transport.request<Organization>(`/api/v1/admin/organizations/${id}`, {
      method: "PUT",
      body: params,
    });
  }

  public async attachProduct(orgId: string, params: AttachProductParams): Promise<ProductOrganization> {
    return this.transport.request<ProductOrganization>(`/api/v1/admin/organizations/${orgId}/products`, {
      method: "POST",
      body: params,
    });
  }

  public async listProducts(orgId: string): Promise<ProductOrganization[]> {
    return this.transport.request<ProductOrganization[]>(`/api/v1/admin/organizations/${orgId}/products`);
  }
}
