export type CanbosoPromotion = {
  type?: string;
  minQty?: number;
  percent?: number;
  bonusQty?: number;
  unitPrice?: number;
  unitUsdPrice?: number;
};

export type CanbosoRawProduct = {
  id?: string | number;
  _id?: string | number;
  productId?: string | number;
  productType?: string;
  sku?: string;
  slug?: string;
  name?: string | { ar?: string; en?: string };
  title?: string;
  description?: string | { ar?: string; en?: string };
  category?: string | { id?: string; name?: string; slug?: string };
  categoryId?: string;
  appSlug?: string;
  brand?: string;
  price?: number | string | { amount?: number | string; currency?: string };
  cost?: number | string;
  amount?: number | string;
  currency?: string;
  availability?: { available?: number | null; sold?: number };
  promotions?: CanbosoPromotion[];
  purchaseRequirements?: Record<string, unknown>;
  stock?: number | boolean | string;
  inStock?: boolean;
  available?: boolean;
  quantity?: number;
  minQuantity?: number;
  maxQuantity?: number;
  duration?: { value?: number; unit?: string } | string;
  durationDays?: number;
  warranty?: string;
  image?: string;
  logo?: string;
  active?: boolean;
  status?: string;
  featured?: boolean;
  [key: string]: unknown;
};

export type CanbosoProductsResponse =
  | CanbosoRawProduct[]
  | {
      data?:
        | CanbosoRawProduct[]
        | { products?: CanbosoRawProduct[]; items?: CanbosoRawProduct[] };
      products?: CanbosoRawProduct[];
      items?: CanbosoRawProduct[];
    };

export type CanbosoPurchaseRequest = {
  productId: string;
  quantity: number;
  [key: string]: unknown;
};

export type CanbosoPurchaseResponse = {
  success?: boolean;
  orderId?: string;
  id?: string;
  status?: string;
  data?: unknown;
  message?: string;
  [key: string]: unknown;
};
