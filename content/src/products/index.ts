import authen from "./authen";
import aqarDesk from "./aqar-desk";
import orbis from "./orbis";
import painfx from "./painfx";
import pharsy from "./pharsy";
import safar from "./safar";

export const featuredProducts = [
  authen,
  orbis,
  pharsy,
  safar,
  aqarDesk,
] as const;
export const products = [...featuredProducts, painfx];

export function getProduct(slug: string) {
  return products.find((product) => product.id === slug);
}

export type {
  ProductContent,
  ProductId,
  ProductLegalLinks,
  ProductLink,
  ProductMedia,
  ProductPlatform,
} from "./types";
