import type { HttpTransport } from "../core/transport";
import type { CatalogItemStatus, ProductEdition, ProductPlan } from "../types";

export interface CreateEditionParams {
  stable_key: string;
  name: string;
  description?: string | null;
  display_order?: number;
}

export interface UpdateEditionParams {
  name?: string;
  description?: string | null;
  status?: CatalogItemStatus;
  display_order?: number;
}

export interface CreatePlanParams {
  edition_id: string;
  stable_key: string;
  name: string;
  description?: string | null;
  display_order?: number;
}

export interface UpdatePlanParams {
  name?: string;
  description?: string | null;
  status?: CatalogItemStatus;
  display_order?: number;
}

export class CatalogService {
  constructor(private readonly transport: HttpTransport) {}

  public async listEditions(productId: string): Promise<ProductEdition[]> {
    return this.transport.request<ProductEdition[]>(`/api/v1/admin/products/${productId}/editions`);
  }

  public async createEdition(productId: string, params: CreateEditionParams): Promise<ProductEdition> {
    return this.transport.request<ProductEdition>(`/api/v1/admin/products/${productId}/editions`, {
      method: "POST",
      body: params,
    });
  }

  public async getEdition(id: string): Promise<ProductEdition> {
    return this.transport.request<ProductEdition>(`/api/v1/admin/editions/${id}`);
  }

  public async updateEdition(id: string, params: UpdateEditionParams): Promise<ProductEdition> {
    return this.transport.request<ProductEdition>(`/api/v1/admin/editions/${id}`, {
      method: "PUT",
      body: params,
    });
  }

  public async listPlans(productId: string): Promise<ProductPlan[]> {
    return this.transport.request<ProductPlan[]>(`/api/v1/admin/products/${productId}/plans`);
  }

  public async createPlan(productId: string, params: CreatePlanParams): Promise<ProductPlan> {
    return this.transport.request<ProductPlan>(`/api/v1/admin/products/${productId}/plans`, {
      method: "POST",
      body: params,
    });
  }

  public async getPlan(id: string): Promise<ProductPlan> {
    return this.transport.request<ProductPlan>(`/api/v1/admin/plans/${id}`);
  }

  public async updatePlan(id: string, params: UpdatePlanParams): Promise<ProductPlan> {
    return this.transport.request<ProductPlan>(`/api/v1/admin/plans/${id}`, {
      method: "PUT",
      body: params,
    });
  }
}
