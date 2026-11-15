import authen from './authen';
import painfx from './painfx';
import pharsy from './pharsy';
import safar from './safar';

export const featuredProducts = [authen, pharsy, safar] as const;
export const products = [...featuredProducts, painfx];

export function getProduct(slug: string) {
	return products.find((product) => product.id === slug);
}

export type { ProductContent, ProductMedia } from './types';
