import { apps } from "../apps/index.js";
import { categories } from "./categories.js";
import type { Catalog } from "../shared/types.js";

export const catalog: Catalog = { categories, apps, isDemo: true };
export const starterCatalog = catalog;
