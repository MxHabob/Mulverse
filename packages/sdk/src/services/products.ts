import type { HttpTransport } from "../core/transport";
import type { Product, ProductStatus, ProductType } from "../types";

export interface CreateProductParams {
  stable_key: string;
  name: string;
  slug: string;
  description?: string | null;
  product_type: ProductType;
}

export interface UpdateProductParams {
  name?: string;
  description?: string | null;
  status?: ProductStatus;
  product_type?: ProductType;
}

export class ProductsService {
  constructor(private readonly transport: HttpTransport) {}

  public async list(): Promise<Product[]> {
    return this.transport.request<Product[]>("/api/v1/admin/products");
  }

  public async get(id: string): Promise<Product> {
    return this.transport.request<Product>(`/api/v1/admin/products/${id}`);
  }

  public async create(params: CreateProductParams): Promise<Product> {
    return this.transport.request<Product>("/api/v1/admin/products", {
      method: "POST",
      body: params,
    });
  }

  public async update(id: string, params: UpdateProductParams): Promise<Product> {
    return this.transport.request<Product>(`/api/v1/admin/products/${id}`, {
      method: "PUT",
      body: params,
    });
  }
}
